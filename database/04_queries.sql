-- 04_queries.sql
-- Queries run in pgAdmin on f11_schools_gis

-- 1. All schools with coordinates
SELECT id, short_name, category, gender, sub_sector,
       ROUND(ST_Y(geom)::numeric, 5) AS lat,
       ROUND(ST_X(geom)::numeric, 5) AS lng
FROM public_schools
ORDER BY id;

-- 2. Filter: girls' institutions run by FDE
SELECT short_name, category, classes, phone
FROM public_schools
WHERE gender = 'Girls' AND managed_by = 'Federal Directorate of Education';

-- 3. Count: schools in each sub-sector (spatial join)
SELECT b.name AS sub_sector, COUNT(s.id) AS schools
FROM subsectors b
LEFT JOIN public_schools s ON ST_Within(s.geom, b.geom)
GROUP BY b.name
ORDER BY b.name;

-- 4. Area of sector F-11 and of each sub-sector in km2
SELECT name, ROUND((ST_Area(geom::geography) / 1000000)::numeric, 2) AS area_km2
FROM study_area
UNION ALL
SELECT name, ROUND((ST_Area(geom::geography) / 1000000)::numeric, 2)
FROM subsectors;

-- 5. Check: every school lies inside the F-11 boundary
SELECT s.short_name, ST_Within(s.geom, a.geom) AS inside_f11
FROM public_schools s, study_area a;

-- 6. Nearest schools to F-11 Markaz (KNN operator <->), distance in metres
SELECT short_name,
       ROUND(ST_Distance(geom::geography,
             ST_SetSRID(ST_MakePoint(72.9880, 33.6840), 4326)::geography)) AS distance_m
FROM public_schools
ORDER BY geom <-> ST_SetSRID(ST_MakePoint(72.9880, 33.6840), 4326)
LIMIT 3;

-- 7. Schools within 500 m of a point (ST_DWithin)
SELECT short_name
FROM public_schools
WHERE ST_DWithin(geom::geography,
                 ST_SetSRID(ST_MakePoint(72.9870, 33.6780), 4326)::geography, 500);

-- 8. Distance between every pair of schools (metres)
SELECT a.short_name AS school_a, b.short_name AS school_b,
       ROUND(ST_Distance(a.geom::geography, b.geom::geography)) AS distance_m
FROM public_schools a
JOIN public_schools b ON a.id < b.id
ORDER BY distance_m;
