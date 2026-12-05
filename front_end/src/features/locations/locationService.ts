import { getFromApi, sendToApi, USE_BUNDLED_DATA } from '@/shared/api';

import defaultLocations from './defaultLocations.json';
import { Location } from './types';

// All backend calls for the locations feature live in this file.

// shortcut: without a backend, saved places only last until the app closes; persist them on the
// device if builds keep shipping without a server.
const bundledSavedIds = new Set<number>();

// Real data: every named campus building, from GET /api/locations.
export async function getLocations(): Promise<Location[]> {
  if (USE_BUNDLED_DATA) return defaultLocations as Location[];
  return await getFromApi('/api/locations');
}

// The buildings the current user has saved, from GET /api/locations/saved.
export async function getSavedPlaces(): Promise<Location[]> {
  if (USE_BUNDLED_DATA) {
    return (defaultLocations as Location[]).filter((location) => bundledSavedIds.has(location.id));
  }
  return await getFromApi('/api/locations/saved');
}

// Saving twice or unsaving a place that isn't saved is fine; the backend ignores it.
export async function savePlace(locationId: number) {
  if (USE_BUNDLED_DATA) {
    bundledSavedIds.add(locationId);
    return;
  }
  await sendToApi('PUT', '/api/locations/saved/' + locationId);
}

export async function unsavePlace(locationId: number) {
  if (USE_BUNDLED_DATA) {
    bundledSavedIds.delete(locationId);
    return;
  }
  await sendToApi('DELETE', '/api/locations/saved/' + locationId);
}
