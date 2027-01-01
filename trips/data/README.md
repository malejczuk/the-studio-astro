# Trip map data

These scripts made the data files in `public/trips/`. You only need them to change the data itself. Adding a missing place is the usual reason.

Put the downloads in `trips/data/src/` (git ignores it), then run the scripts from this folder.

| Output | Script | Needs in `src/` |
|---|---|---|
| `places-*.json`, `regions.json`, `countries.json` | `python3 places.py` | `cities500.txt` (GeoNames, from npm `cities-500-structured@1.0.1`, `dist/`); `cities.json/` (the package folder of npm `cities.json@1.1.67`); `countries.json` (from pip `geonamescache==3.0.2`, `data/`) |
| `src/towns.tsv`, read by `places.py` | `pip install duckdb`, then `python3 towns.py` (before `places.py`) | `divisions.parquet`: the one file under `theme=divisions/type=division/` in an Overture Maps release (used: 2026-12-16.0), from the public S3 bucket `overturemaps-us-west-2` |
| `flags.json`, `provinces.json` | `npm i`, then `node provinces-1.mjs && node provinces-2.mjs` | `adm1.geojson` (Natural Earth 1:10m admin 1). Run `places.py` first |
| `sat/*.webp` | `python3 satellite.py` (needs opencv, numpy, pillow) | Natural Earth 1:10m shaded relief as `sr.tif`, a land color image as `alb.jpg`, NASA Blue Marble `world.topo.bathy.200407.3x5400x2700.jpg`, and Natural Earth `ne_10m_land.geojson` and `ne_10m_lakes.geojson` |
| `world-50m.json`, `world-10m.json` | copied | `countries-50m.json` and `countries-10m.json` from npm `world-atlas@2.0.2` |
| `roads.json` | `python3 roads.py` | `ne_10m_roads.geojson` (Natural Earth 1:10m roads), and `world-10m.json` in the app for the shoreline |
| `rails.json` | `python3 roads.py rails` (needs shapely) | `ne_10m_railroads.geojson` (Natural Earth 1:10m railroads), and `world-10m.json` in the app |
| `rivers.json` | none kept | Rivers (Natural Earth) were converted once and the script was not kept |

## Add a missing place

Add a line to `extra-places.txt` as `country code|name|latitude|longitude|elevation in meters|population|other spellings`, then run `python3 places.py`. The elevation and the last two are optional. If the region comes out wrong, give its code from `regions.json` with the country, like `CA.04`.

The Canadian national parks there are from Wikipedia's list, at the center of each park. 

GeoNames' list only has places with about 500 people or more, and misses some larger ones. `towns.py` fills in cities and towns everywhere from OpenStreetMap, and villages and hamlets in Canada. To include another country's, add its code to `SMALL` there. Those places have no population or elevation. The places files are under the ODbL because of them: keep the OpenStreetMap credit in `index.html`.

After changing any data file, raise the version `V` in `public/trips/sw.js`. Otherwise returning visitors keep the old data.
