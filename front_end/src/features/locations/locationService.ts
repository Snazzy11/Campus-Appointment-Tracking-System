import { getFromApi } from '@/shared/api';

import { Location } from './types';

// All backend calls for the locations feature live in this file.

// Real data: every named campus building, from GET /api/locations.
export async function getLocations(): Promise<Location[]> {
  return await getFromApi('/api/locations');
}

// The buildings the current user has saved, from GET /api/locations/saved.
export async function getSavedPlaces(): Promise<Location[]> {
  return await getFromApi('/api/locations/saved');
}
