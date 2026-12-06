// FAKE DATA: this file returns sample data until the backend has an endpoint for the Home
// summary. Screens call getHomeSummary() exactly as they will call the real one, so only this
// file needs to change. See FRONTEND_TASKS.md.

import { simulateRequest } from '@/shared/fakeBackend';

import { HomeSummary } from './types';

export async function getHomeSummary(): Promise<HomeSummary> {
  await simulateRequest();

  return {
    today: '2026-11-17',
    heroTitle: 'A good day to get connected.',

    appointments: [
      {
        id: '1',
        type: 'class',
        title: 'CPS 340 - Algorithms',
        startTime: '10:00',
        endTime: '10:50',
        location: 'Pearce Hall 127',
        detail: 'Class',
        person: 'Course instructor',
        date: '2026-11-17',
      },
      {
        id: '2',
        type: 'meeting',
        title: 'Academic Advising',
        startTime: '12:30',
        endTime: '13:00',
        location: 'Ronan Hall 250',
        detail: 'Advising appointment',
        person: 'Jane Doe',
        date: '2026-11-17',
      },
      {
        id: '3',
        type: 'meeting',
        title: 'Senior Design Meeting',
        startTime: '15:00',
        endTime: '16:00',
        location: 'Pearce Hall 213',
        detail: 'Group project meet up',
        person: 'Project teammates',
        date: '2026-11-17',
      },
    ],
  };
}
