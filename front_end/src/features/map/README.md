# Campus building map

The Map tab reads building names and coordinates from `GET /api/locations`.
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

The checked-in `data/greater_cmu_area.osm` currently imports 68 named locations.
The importer skips existing names, so re-running it does not refresh coordinates.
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

Walking routes, entrance geometry and current-location permissions are separate
follow-up work. Selecting a building currently centers the map; it does not
calculate directions.
