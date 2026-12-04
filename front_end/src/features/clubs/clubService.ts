// FAKE DATA: this file returns three sample organizations until the backend has an
// organizations endpoint. Screens call these functions exactly as they will call the real ones,
// so only this file needs to change. See FRONTEND_TASKS.md.

import { getLocations } from '@/features/locations/locationService';
import { simulateRequest } from '@/shared/fakeBackend';

import { Meetup, Organization } from './types';

// In the design, all three organizations share the same sample meetup.
const SAMPLE_MEETUP: Meetup = {
  title: 'An open table for big ideas',
  date: '2026-11-19',
  startTime: '18:00',
  location: 'Demo campus · Student union',
  locationId: null, // filled in by sampleOrganizations()
};

// shortcut: the sample meetup finds its building by name; the real endpoint should return its location ID.
const SAMPLE_MEETUP_BUILDING = 'Bovee University Center';

const SAMPLE_ORGANIZATIONS: Organization[] = [
  {
    id: 'computing-society',
    initials: 'CS',
    name: 'Computing Society',
    category: 'technology',
    categoryLabel: 'Technology',
    shortDescription: 'Build, learn, connect.',
    tagline: 'Find your next “I made that.”',
    description:
      'Meet curious students, swap ideas, and build something together. Everyone is welcome, whether you are just starting or already creating.',
    nextMeetup: SAMPLE_MEETUP,
  },
  {
    id: 'outdoor-collective',
    initials: 'OC',
    name: 'Outdoor Collective',
    category: 'outdoors',
    categoryLabel: 'Outdoors',
    shortDescription: 'Take the scenic route.',
    tagline: 'Make room for the outdoors.',
    description:
      'Get outside with a welcoming community. Share walks, fresh air, and new perspectives. All experience levels are welcome.',
    nextMeetup: SAMPLE_MEETUP,
  },
  {
    id: 'creative-circle',
    initials: 'CC',
    name: 'Creative Circle',
    category: 'arts',
    categoryLabel: 'Arts',
    shortDescription: 'Make something together.',
    tagline: 'A little space to create.',
    description:
      'Share ideas, try a new medium, and create alongside other students. Bring your curiosity; you do not need to be an artist.',
    nextMeetup: SAMPLE_MEETUP,
  },
];

// The sample organizations, with the meetup building's real database ID.
async function sampleOrganizations(): Promise<Organization[]> {
  await simulateRequest();
  // If the buildings can't load, clubs still show; only the Map button is hidden.
  const locations = await getLocations().catch(() => []);
  const locationId =
    locations.find((location) => location.name === SAMPLE_MEETUP_BUILDING)?.id ?? null;
  return SAMPLE_ORGANIZATIONS.map((organization) =>
    organization.nextMeetup
      ? { ...organization, nextMeetup: { ...organization.nextMeetup, locationId } }
      : organization,
  );
}

export async function getOrganizations(): Promise<Organization[]> {
  return await sampleOrganizations();
}

// Returns one organization, or null if there is none with that id.
export async function getOrganization(id: string): Promise<Organization | null> {
  const organizations = await sampleOrganizations();
  return organizations.find((organization) => organization.id === id) ?? null;
}
