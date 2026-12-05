import { getFromApi, USE_BUNDLED_DATA } from '@/shared/api';

import defaultRsos from './defaultRsos.json';
import { RSO } from './types';

// All backend calls for the RSOs are in this function.
export async function getRSOs(): Promise<RSO[]> {
  if (USE_BUNDLED_DATA) return defaultRsos;
  return await getFromApi('/api/rsos');
}
