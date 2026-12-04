// The shape of one location, as returned by GET /api/locations.
// Keep this in sync with LocationOut in back_end/cats/api/routers/locations/locations.py
export type Location = {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  // The building's footprint as GeoJSON, or null if it's only mapped as a point.
  // coordinates: polygons -> rings (the first ring is the outside, the rest are holes) -> [lon, lat].
  outline: { type: 'MultiPolygon'; coordinates: number[][][][] } | null;
};
