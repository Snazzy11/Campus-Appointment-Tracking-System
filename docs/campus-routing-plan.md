# Campus routing plan

Goal: walking directions between campus buildings, door to door, shown on the Map tab.
Outdoor routes only; routing through a building's interior is out of scope.

## Where we are

| Stage | What                               | Status                                 |
| ----- | ---------------------------------- | -------------------------------------- |
| 1     | Building outlines                  | **Done** (`feature/building-outlines`) |
| 2     | Doorways (entrances)               | Not started                            |
| 3     | Walking graph and route API        | Not started                            |
| 4     | Route on the map                   | Not started                            |
| 5     | Accessibility, closures, pgRouting | Later, only if needed                  |

### Stage 1: building outlines (done)

- `locations.outline` (MultiPolygon, SRID 4326) next to the existing `position` point.
  `position` stays: it's the marker and what the map zooms to.
- Migration: `alembic/versions/2026_12_03_2049-b6a95ac74110_add_location_outlines.py`.
- `scripts/import_osm_locations.py` (`make import-osm`) stores each building's footprint and fills in
  outlines for buildings already in the database. Rows are **updated in place, never re-created**:
  `saved_locations` points at `locations.id`, and its foreign key cascades, so deleting a building
  deletes everyone's saved place for it.
- `GET /api/locations` (and `/api/locations/saved`) return `outline` as GeoJSON, or `null`.
  67 of 68 buildings have one (the Data Center is a single point in OSM). The full list is about
  40 KB uncompressed.
- Map tab draws the outlines on web (MapLibre fill/line layers) and native (`react-native-maps`
  `<Polygon>`). The selected building is filled darker; tapping an outline selects it.

## What the OSM data gives us

Measured on `data/greater_cmu_area.osm` (2026-12-03):

- 1,430 building outlines in the export; 68 named buildings on campus.
- 57 entrances on campus (`entrance=yes`, no `door=*` detail). Only **21 of 68** buildings have one.
- ~2,000 `highway=footway` ways and ~775 crossings. Built as a graph: 3,303 nodes, 5,813 edges,
  and the largest connected piece holds 3,092 nodes (94%). The rest are 139 small islands
  (paths that stop short of a junction).

So: outlines and paths are good enough to start; doorways are the data gap.

## Stage 2: doorways

**Schema** (new table, new migration):

```
entrances
  id           int pk
  location_id  int fk -> locations.id, on delete cascade
  position     geometry(Point, 4326), GiST index
  kind         text: 'main' | 'accessible' | 'service' | 'other'
  source       text: 'osm' | 'manual'
  osm_id       bigint null, unique (so re-imports update instead of duplicating)
```

**Import:** extend `import_osm_locations.py` (or a sibling script) to read `entrance=*` nodes,
attach each to the building whose outline it touches (`ST_DWithin(outline, point, ~2 m)` in a
projected/geography sense), and upsert on `osm_id`. Never overwrite `source = 'manual'` rows.

**Filling the gap (47 buildings without doors):** two options, decide as a team:

1. _Preferred:_ add the doors to OpenStreetMap itself (iD editor, `entrance=main` etc.), then
   re-export and re-import. Fixes it for everyone, and the import stays the single source.
2. Enter them by hand as `source = 'manual'` rows (a small admin script or SQL seed file).

Until a building has a door, use its `position` point as a fallback route endpoint and say so in
the response (`"approximate": true`).

**Validation (test this):** every entrance is within ~2 m of its building's outline; no building
has two entrances at the same spot.

**API:** add `entrances: [{ id, kind, longitude, latitude }]` to `LocationOut`, or a separate
`GET /api/locations/{id}/entrances` if the list response gets too big.

## Stage 3: walking graph and route API

**Recommended start: Python in memory, no new database extension.**

- Build the graph once at API startup with `osmnx` (already a dependency):
  `ox.graph_from_xml(osm_file)`, filtered to walkable ways (`footway`, `path`, `pedestrian`,
  `steps`, `crossing`, `service`, `residential`, ...). Keep edge `length` in meters.
- Connect each entrance to the graph: the nearest edge
  (`ox.distance.nearest_edges`), split it at the closest point, and add a short "door link" edge.
- Route with `networkx.shortest_path(G, a, b, weight="length")`; ~3k nodes is instant.
- Drop the small disconnected islands at build time, or snap doors only to the largest component
  so a route never starts on an island.

**Endpoint:**

```
GET /api/routes?from=<location_id>&to=<location_id>
-> {
     "distance_m": 412,
     "duration_s": 300,            // distance / 1.4 m/s walking speed
     "from_entrance": { ... } | null,
     "to_entrance": { ... } | null,
     "approximate": false,         // true if a building had no door and we used its center
     "path": { "type": "LineString", "coordinates": [[lon, lat], ...] }
   }
```

Pick the door pair that gives the shortest route (try each door of A against each door of B; there
are only a few per building). Return 404 for unknown buildings, 422 if no route connects them.

**Tests (pytest, no Postgres needed for the graph part):** a tiny hand-made graph: two buildings,
a path between them, a door each; check the route goes door to door and its length. Plus one
"no route" case (disconnected islands).

**Load:** the graph lives in each API process's memory. That's fine for one server; if we ever run
several workers, each builds its own copy at startup (a second or two), which is still fine.

## Stage 4: route on the map

- `features/map/routeService.ts`: `getRoute(fromId, toId)` → `getFromApi('/api/routes?...')`.
- Map tab: a "Directions from…" choice on the selected building (start with: from a second
  selected/saved building; "from my location" needs a location-permission design, see below).
- Draw `path`: MapLibre `line` layer on web, `<Polyline>` on native. Show distance and minutes.
- Highlight the start and end doors as small markers.

## Stage 5: later, only when needed

- **Current location as the start point:** needs `expo-location`, a permission prompt and a
  design for "permission denied". Snap the user's point to the nearest graph edge.
- **Step-free routes:** exclude `highway=steps` edges. OSM rarely has slope/surface data for
  campus paths, so present this as "avoids known stairs", not a wheelchair guarantee.
- **Closures** (construction, events): a `path_closures` table that removes edges at route time.
  At that point moving routing into Postgres with **pgRouting** starts to pay off. Our
  `postgis/postgis` Docker image does **not** include pgRouting; we'd switch to a
  `pgrouting/pgrouting` image (see `DEMO_PLAYGROUND/applicaton buildout/deploy/spatial/Dockerfile`).
- **Refreshing the OSM export:** re-running the importer must keep IDs; outlines and coordinates
  for existing buildings are only filled in when empty today. Add an explicit "refresh geometry"
  mode if the campus map changes.

## Reference

`DEMO_PLAYGROUND/applicaton buildout/` has an earlier, larger prototype design for the same idea
(`docs/architecture/geospatial-design.md`, `backend/app/geospatial/`, `spatial_tests/test_routing.py`).
Useful for schema ideas and edge cases; it was never wired into this app.
