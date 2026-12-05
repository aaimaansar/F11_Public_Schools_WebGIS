-- 03_insert_data.sql
-- Run while connected to f11_schools_gis

-- 1. Study area: sector F-11 outline (OpenStreetMap way 721235900)
INSERT INTO study_area (name, osm_ref, geom)
VALUES ('F-11', 'w721235900', ST_GeomFromText('POLYGON((72.975566 33.684159, 72.984674 33.672058, 73.000560 33.680855, 72.991728 33.692620, 72.980074 33.686558, 72.975566 33.684159))', 4326));

-- 2. Sub-sectors F-11/1 to F-11/4 (OpenStreetMap residential areas)
INSERT INTO subsectors (name, osm_ref, geom) VALUES
('F-11/1', 'w18811308', ST_GeomFromText('POLYGON((72.980272 33.677901, 72.984623 33.672261, 72.996223 33.678439, 72.996189 33.678487, 72.994960 33.680221, 72.994843 33.680340, 72.994399 33.680792, 72.993833 33.681327, 72.993021 33.681757, 72.992507 33.681909, 72.992103 33.681983, 72.991904 33.682020, 72.991837 33.681992, 72.991131 33.682122, 72.991022 33.682181, 72.990944 33.682195, 72.988987 33.682503, 72.987431 33.682753, 72.986635 33.683114, 72.986077 33.682801, 72.985718 33.682465, 72.985347 33.681882, 72.984666 33.680757, 72.984181 33.680098, 72.980272 33.677901))', 4326)),
('F-11/2', 'w18811376', ST_GeomFromText('POLYGON((72.975566 33.684159, 72.980187 33.678015, 72.983597 33.679996, 72.984164 33.680581, 72.984722 33.681695, 72.985202 33.682560, 72.985700 33.683010, 72.986215 33.683417, 72.982933 33.688032, 72.975566 33.684159))', 4326)),
('F-11/3', 'w18811547', ST_GeomFromText('POLYGON((72.983368 33.687927, 72.985059 33.685584, 72.987313 33.686748, 72.987826 33.686037, 72.988163 33.685570, 72.988429 33.685220, 72.988669 33.685063, 72.988918 33.684991, 72.989379 33.684934, 72.989413 33.684930, 72.991572 33.684663, 72.992302 33.685341, 72.992963 33.685656, 72.995699 33.687067, 72.991615 33.692241, 72.991366 33.692111, 72.983368 33.687927))', 4326)),
('F-11/4', 'w18811638', ST_GeomFromText('POLYGON((72.991453 33.682570, 72.992471 33.682399, 72.993759 33.681935, 72.994703 33.681399, 72.996591 33.679007, 73.000239 33.680864, 72.995847 33.686649, 72.993373 33.685328, 72.992621 33.684870, 72.992214 33.684435, 72.991742 33.683721, 72.991453 33.682570))', 4326));

-- 3. Public-sector schools and colleges in F-11
INSERT INTO public_schools (name, short_name, category, level, classes, gender, managed_by, fde_list_no,
                            address, phone, data_source, osm_ref, remarks, geom)
VALUES
('Islamabad Model College for Boys F-11/1', 'IMCB F-11/1', 'Model College', 'Secondary and Higher Secondary', 'VI-XII', 'Boys', 'Federal Directorate of Education', 902, 'Street 73, F-11/1', '051-9266223', 'FDE list, OpenStreetMap', 'w782031691', NULL,
        ST_SetSRID(ST_MakePoint(72.98591, 33.67611), 4326)),
('Islamabad Model College for Girls F-11/3', 'IMCG F-11/3', 'Model College', 'Secondary and Higher Secondary', 'VI-XII', 'Girls', 'Federal Directorate of Education', 903, 'Street 43, F-11/3', '051-9266931', 'FDE list, OpenStreetMap', 'w708273200', NULL,
        ST_SetSRID(ST_MakePoint(72.99110, 33.68862), 4326)),
('Islamabad Model School for Girls (VI-X) F-11/1', 'IMSG F-11/1', 'Model School', 'Middle and Secondary', 'VI-X', 'Girls', 'Federal Directorate of Education', 276, 'Street 73, F-11/1', '051-9266260', 'FDE list, OpenStreetMap', 'w782031685', 'Named Islamabad Model College for Girls in OpenStreetMap',
        ST_SetSRID(ST_MakePoint(72.98823, 33.67895), 4326)),
('OPF Girls College F-11', 'OPF Girls College', 'Foundation College', 'School and College', 'Not verified', 'Girls', 'Overseas Pakistanis Foundation', NULL, 'Hilal Road, near F-11 Markaz', NULL, 'OpenStreetMap', 'w1308564501', 'Run by OPF, a government foundation under the Ministry of Overseas Pakistanis',
        ST_SetSRID(ST_MakePoint(72.98375, 33.68569), 4326)),
('Federal Government College of Home Economics and Management Sciences', 'FGCHE&MS F-11', 'Degree College', 'Intermediate and Degree', 'XI and above', 'Girls', 'Federal Government', NULL, 'Street 60, Hilal Road, F-11/1', '051-9267005', 'OpenStreetMap', 'w782032519', 'Listed on Google Maps as Institute of Home Economics, Art and Design',
        ST_SetSRID(ST_MakePoint(72.99450, 33.67929), 4326));

-- 4. Fill the sub_sector column with a spatial join (point inside polygon).
--    A school that is not inside any sub-sector polygon is in F-11 Markaz.
UPDATE public_schools s
SET    sub_sector = COALESCE(
         (SELECT b.name FROM subsectors b WHERE ST_Within(s.geom, b.geom) LIMIT 1),
         'F-11 Markaz');

SELECT id, short_name, sub_sector, ST_AsText(geom) AS location FROM public_schools ORDER BY id;
