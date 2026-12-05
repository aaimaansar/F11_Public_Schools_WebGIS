// F-11 Public Schools Web GIS - Express API
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const express = require("express");
const pool = require("./db");

const app = express();
app.use(express.static(path.join(__dirname, "public")));

const GENDERS = ["Boys", "Girls", "Co-education"];
const CATEGORIES = ["Model School", "Model College", "Foundation College", "Degree College"];

// columns sent for every school
const SCHOOL_COLUMNS = `
    id, name, short_name, category, level, classes, gender, managed_by, fde_list_no,
    sub_sector, address, phone, data_source, osm_ref, remarks,
    ST_Y(geom) AS lat, ST_X(geom) AS lng`;

// turn database rows into a GeoJSON FeatureCollection
function toGeoJSON(rows) {
    return {
        type: "FeatureCollection",
        features: rows.map(({ lat, lng, ...props }) => ({
            type: "Feature",
            geometry: { type: "Point", coordinates: [Number(lng), Number(lat)] },
            properties: props
        }))
    };
}

// read and check lat / lng from the query string
function readPoint(query) {
    const lat = Number(query.lat);
    const lng = Number(query.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < 33.4 || lat > 34.0 || lng < 72.7 || lng > 73.4) {
        return null;
    }
    return { lat, lng };
}

// GET /api/schools?gender=&category=&sub_sector=&search=
app.get("/api/schools", async (req, res, next) => {
    try {
        const where = [];
        const values = [];
        const { gender, category, sub_sector, search } = req.query;

        if (gender) {
            if (!GENDERS.includes(gender)) return res.status(400).json({ error: "Unknown gender value" });
            values.push(gender);
            where.push(`gender = $${values.length}`);
        }
        if (category) {
            if (!CATEGORIES.includes(category)) return res.status(400).json({ error: "Unknown category" });
            values.push(category);
            where.push(`category = $${values.length}`);
        }
        if (sub_sector) {
            if (!/^F-11(\/[1-4]| Markaz)$/.test(sub_sector)) return res.status(400).json({ error: "Unknown sub-sector" });
            values.push(sub_sector);
            where.push(`sub_sector = $${values.length}`);
        }
        if (search) {
            if (search.length > 60) return res.status(400).json({ error: "Search text is too long" });
            values.push(`%${search}%`);
            where.push(`(name ILIKE $${values.length} OR short_name ILIKE $${values.length} OR address ILIKE $${values.length})`);
        }

        const sql = `SELECT ${SCHOOL_COLUMNS} FROM public_schools
                     ${where.length ? "WHERE " + where.join(" AND ") : ""}
                     ORDER BY id`;
        const result = await pool.query(sql, values);
        res.json(toGeoJSON(result.rows));
    } catch (err) {
        next(err);
    }
});

// GET /api/schools/:id
app.get("/api/schools/:id", async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: "Invalid id" });
        const result = await pool.query(`SELECT ${SCHOOL_COLUMNS} FROM public_schools WHERE id = $1`, [id]);
        if (!result.rows.length) return res.status(404).json({ error: "School not found" });
        res.json(toGeoJSON(result.rows).features[0]);
    } catch (err) {
        next(err);
    }
});

// GET /api/boundary - outline of sector F-11
app.get("/api/boundary", async (req, res, next) => {
    try {
        const result = await pool.query(`
            SELECT name, ROUND((ST_Area(geom::geography) / 1000000)::numeric, 2) AS area_km2,
                   ST_AsGeoJSON(geom)::json AS geometry
            FROM study_area`);
        res.json({
            type: "FeatureCollection",
            features: result.rows.map(({ geometry, ...props }) => ({ type: "Feature", geometry, properties: props }))
        });
    } catch (err) {
        next(err);
    }
});

// GET /api/subsectors - sub-sector polygons with the number of schools inside each
app.get("/api/subsectors", async (req, res, next) => {
    try {
        const result = await pool.query(`
            SELECT b.name,
                   ROUND((ST_Area(b.geom::geography) / 1000000)::numeric, 2) AS area_km2,
                   COUNT(s.id)::int AS school_count,
                   ST_AsGeoJSON(b.geom)::json AS geometry
            FROM subsectors b
            LEFT JOIN public_schools s ON ST_Within(s.geom, b.geom)
            GROUP BY b.id
            ORDER BY b.name`);
        res.json({
            type: "FeatureCollection",
            features: result.rows.map(({ geometry, ...props }) => ({ type: "Feature", geometry, properties: props }))
        });
    } catch (err) {
        next(err);
    }
});

// GET /api/stats - counts for the dashboard
app.get("/api/stats", async (req, res, next) => {
    try {
        const [total, byGender, byCategory, bySector] = await Promise.all([
            pool.query("SELECT COUNT(*)::int AS n FROM public_schools"),
            pool.query("SELECT gender AS label, COUNT(*)::int AS n FROM public_schools GROUP BY gender ORDER BY n DESC"),
            pool.query("SELECT category AS label, COUNT(*)::int AS n FROM public_schools GROUP BY category ORDER BY n DESC"),
            pool.query("SELECT sub_sector AS label, COUNT(*)::int AS n FROM public_schools GROUP BY sub_sector ORDER BY sub_sector")
        ]);
        res.json({
            total: total.rows[0].n,
            gender: byGender.rows,
            category: byCategory.rows,
            sub_sector: bySector.rows
        });
    } catch (err) {
        next(err);
    }
});

// GET /api/options - values for the drop-down lists
app.get("/api/options", async (req, res, next) => {
    try {
        const sectors = await pool.query("SELECT DISTINCT sub_sector FROM public_schools ORDER BY sub_sector");
        res.json({
            gender: GENDERS,
            category: CATEGORIES,
            sub_sector: sectors.rows.map(r => r.sub_sector)
        });
    } catch (err) {
        next(err);
    }
});

// GET /api/nearest?lat=&lng=&limit= - closest schools to a point (KNN), distance in metres
app.get("/api/nearest", async (req, res, next) => {
    try {
        const p = readPoint(req.query);
        if (!p) return res.status(400).json({ error: "Give a valid lat and lng in Islamabad" });
        const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 3, 1), 10);
        const result = await pool.query(`
            SELECT ${SCHOOL_COLUMNS},
                   ROUND(ST_Distance(geom::geography, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography)) AS distance_m
            FROM public_schools
            ORDER BY geom <-> ST_SetSRID(ST_MakePoint($1, $2), 4326)
            LIMIT $3`, [p.lng, p.lat, limit]);
        res.json(toGeoJSON(result.rows));
    } catch (err) {
        next(err);
    }
});

// GET /api/within?lat=&lng=&radius= - schools inside a circle (ST_DWithin)
app.get("/api/within", async (req, res, next) => {
    try {
        const p = readPoint(req.query);
        if (!p) return res.status(400).json({ error: "Give a valid lat and lng in Islamabad" });
        const radius = Number(req.query.radius);
        if (!Number.isFinite(radius) || radius < 100 || radius > 5000) {
            return res.status(400).json({ error: "Radius must be between 100 and 5000 m" });
        }
        const result = await pool.query(`
            SELECT ${SCHOOL_COLUMNS},
                   ROUND(ST_Distance(geom::geography, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography)) AS distance_m
            FROM public_schools
            WHERE ST_DWithin(geom::geography, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography, $3)
            ORDER BY distance_m`, [p.lng, p.lat, radius]);
        res.json(toGeoJSON(result.rows));
    } catch (err) {
        next(err);
    }
});

// unknown API route
app.use("/api", (req, res) => res.status(404).json({ error: "Route not found" }));

// database or other server error
app.use((err, req, res, next) => {
    console.error(err.message);
    res.status(500).json({ error: "Server error, please check the database connection" });
});

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => console.log(`F-11 Schools Web GIS running at http://localhost:${PORT}`));
