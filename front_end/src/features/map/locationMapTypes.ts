import type { Location } from '@/features/locations/types';

export type LocationMapProps = {
  buildings: Location[];
  selected?: Location;
  onSelect: (id: number) => void;
};
