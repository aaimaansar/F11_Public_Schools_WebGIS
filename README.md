# F-11 Public Schools Web GIS

Web GIS Application - Assignment 3
Aaima Ansar (FA23-BRG-005)
Department of Remote Sensing and GIS, COMSATS University Islamabad

A dynamic Web GIS of the public-sector schools and colleges in sector F-11, Islamabad.
The data is stored in PostgreSQL with PostGIS, served by a Node.js / Express API and shown on a Leaflet map
with a purple and lavender interface.

![Home page](screenshots/w01_home.jpg)

## Features

- 5 public-sector institutions stored in a PostGIS point table (`public_schools`)
- F-11 boundary (`study_area`) and its four sub-sectors (`subsectors`) stored as polygons
- Sub-sector of each school found with a point-in-polygon join (`ST_Within`)
- Pop-ups with the attributes of each school, and the area and school count of each sub-sector
- Search by name or address, filter by gender, category and sub-sector
- Nearest schools to a clicked point (KNN `<->` and `ST_Distance`)
- Schools within a chosen radius of a clicked point (`ST_DWithin`)
- Map controls: zoom, zoom to F-11, my location, full screen, layer switcher
  (OpenStreetMap, Esri Light Gray, Esri Satellite), scale bar, legend and mouse coordinates
- Works on mobile: the map comes first and the panel moves below it

## Folder structure

```
database/
  01_create_database.sql   create the database
  02_create_tables.sql     enable PostGIS, create study_area, subsectors and public_schools
  03_insert_data.sql       boundary, 4 sub-sectors, 5 schools, sub-sector spatial join
  04_queries.sql           filter, count, area, nearest, within and distance queries
public/
  index.html, style.css, script.js   Leaflet website
server.js        Express API
db.js            PostgreSQL connection
.env.example     settings template
screenshots/     pgAdmin and website screenshots
```

## How to run

1. Install PostgreSQL with the PostGIS extension (Stack Builder) and Node.js.
2. In pgAdmin or psql run `database/01_create_database.sql`, then connect to `f11_schools_gis`
   and run `02_create_tables.sql` and `03_insert_data.sql`.
3. Copy `.env.example` to `.env` and enter your PostgreSQL password.
4. Install packages and start the server:

```
npm install
npm start
```

5. Open http://localhost:3000

## API

| Method | Route | Description |
|---|---|---|
| GET | /api/schools | all schools as GeoJSON, filters: `gender`, `category`, `sub_sector`, `search` |
| GET | /api/schools/:id | one school |
| GET | /api/boundary | F-11 boundary polygon with its area |
| GET | /api/subsectors | sub-sector polygons with area and number of schools |
| GET | /api/stats | counts by gender, category and sub-sector |
| GET | /api/options | values for the drop-down lists |
| GET | /api/nearest?lat=&lng=&limit= | nearest schools with distance (m) |
| GET | /api/within?lat=&lng=&radius= | schools within a radius (100 to 5000 m) |

## Data

| Institution | Sub-sector | Sources |
|---|---|---|
| Islamabad Model College for Boys F-11/1 | F-11/1 | FDE list (no. 902), OpenStreetMap |
| Islamabad Model College for Girls F-11/3 | F-11/3 | FDE list (no. 903), OpenStreetMap, Google Maps |
| Islamabad Model School for Girls (VI-X) F-11/1 | F-11/1 | FDE list (no. 276), OpenStreetMap, Google Maps |
| OPF Girls College F-11 | F-11/2 | OpenStreetMap, Google Maps |
| Federal Government College of Home Economics and Management Sciences | F-11/1 | OpenStreetMap, Google Maps |

Locations and the F-11 / sub-sector boundaries are from OpenStreetMap (© OpenStreetMap contributors, ODbL),
collected in December 2026 through Nominatim. Names were checked against the institution list of the
Federal Directorate of Education (fde.gov.pk) and Google Maps. Phone numbers are from the FDE list and Google Maps.
The class ranges of the two model colleges, the OPF college and the home economics college are from general
public information and were not checked in the field.
