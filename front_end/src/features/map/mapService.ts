import { getLocations } from '@/features/locations/locationService';

// Building coordinates are imported from OSM into PostGIS and served by /api/locations.
export const getCampusBuildings = getLocations;
