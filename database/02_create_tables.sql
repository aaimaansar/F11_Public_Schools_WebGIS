-- 02_create_tables.sql
-- Run while connected to f11_schools_gis

CREATE EXTENSION IF NOT EXISTS postgis;
SELECT PostGIS_Version();

DROP TABLE IF EXISTS public_schools;
DROP TABLE IF EXISTS subsectors;
DROP TABLE IF EXISTS study_area;

-- Outline of sector F-11 (polygon)
CREATE TABLE study_area (
    id      SERIAL PRIMARY KEY,
    name    VARCHAR(20) NOT NULL,
    osm_ref VARCHAR(20),
    geom    GEOMETRY(Polygon, 4326) NOT NULL
);

-- Sub-sectors F-11/1, F-11/2, F-11/3 and F-11/4 (polygons)
CREATE TABLE subsectors (
    id      SERIAL PRIMARY KEY,
    name    VARCHAR(20) NOT NULL UNIQUE,
    osm_ref VARCHAR(20),
    geom    GEOMETRY(Polygon, 4326) NOT NULL
);

-- Public-sector schools and colleges (points)
CREATE TABLE public_schools (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(150) NOT NULL,
    short_name  VARCHAR(40)  NOT NULL,
    category    VARCHAR(30)  NOT NULL
                CHECK (category IN ('Model School', 'Model College', 'Foundation College', 'Degree College')),
    level       VARCHAR(50),
    classes     VARCHAR(20),
    gender      VARCHAR(20)  NOT NULL CHECK (gender IN ('Boys', 'Girls', 'Co-education')),
    managed_by  VARCHAR(80)  NOT NULL,
    fde_list_no INTEGER,
    sub_sector  VARCHAR(20),
    address     VARCHAR(150),
    phone       VARCHAR(20),
    data_source VARCHAR(60)  NOT NULL,
    osm_ref     VARCHAR(20),
    remarks     VARCHAR(200),
    geom        GEOMETRY(Point, 4326) NOT NULL,
    created_at  TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_study_area_geom     ON study_area     USING GIST (geom);
CREATE INDEX idx_subsectors_geom     ON subsectors     USING GIST (geom);
CREATE INDEX idx_public_schools_geom ON public_schools USING GIST (geom);
