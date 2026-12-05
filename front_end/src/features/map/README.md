# Campus building map

The Map tab reads building names, coordinates and outlines from `GET /api/locations`.
The existing OSM importer stores building centroids as PostGIS points. Saved
places (`saved_locations`) reference these rows by ID, so the importer must keep
IDs stable (it does: it skips names that already exist).

## Local setup

From the repository root, after the normal project setup:

```sh
make backend-up
make import-osm
make web-up
```

Open the Map tab. Search for a building or tap a marker to select it.
Saved places link to the same database building IDs. An empty database shows
an empty state; a failed API request shows a retry button.

The checked-in `data/greater_cmu_area.osm` currently imports 68 named locations,
67 of them with an outline (footprint). Re-running the importer adds new buildings
and fills in missing outlines, but never changes existing coordinates or IDs.
These are building centers, not entrances; unnamed buildings and duplicate
names may be omitted by the current importer.

## Rendering

- `LocationMap.tsx`: native iOS/Android map using `react-native-maps`.
- `LocationMap.web.tsx`: MapLibre browser map with OpenFreeMap Positron tiles.
- `MapScreen.tsx`: shared search, selection, loading and error states.
- `mapService.ts`: reuses the locations API client.

The browser basemap needs internet access and uses a public tile service;
PostGIS supplies the building markers, not the basemap tiles.
OpenStreetMap attribution is displayed for the imported building data.

Native maps can be tried in Expo Go. Standalone Android builds need Google Maps
configuration; follow the [Expo map setup](https://docs.expo.dev/versions/v58.0.0/sdk/map-view/).
Native device rendering has not yet been verified for this integration.

Outlines are drawn on both maps; the selected building is filled darker, and
tapping an outline selects its building.

Walking routes, entrances and current-location permissions are follow-up work;
the plan is in [`docs/campus-routing-plan.md`](../../../../docs/campus-routing-plan.md).
Selecting a building currently centers the map; it does not calculate directions.
