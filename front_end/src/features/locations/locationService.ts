import { getFromApi, sendToApi } from '@/shared/api';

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

// Saving twice or unsaving a place that isn't saved is fine; the backend ignores it.
export async function savePlace(locationId: number) {
  await sendToApi('PUT', '/api/locations/saved/' + locationId);
}

export async function unsavePlace(locationId: number) {
  await sendToApi('DELETE', '/api/locations/saved/' + locationId);
}
