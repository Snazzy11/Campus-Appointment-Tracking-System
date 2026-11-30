// The Schedule tab's data, from GET /api/events. The backend answers for the current user
// (for now the default user from the root .env; see back_end/cats/users/service.py).
// `make seed-schedule` fills the database with a sample schedule.

import { getFromApi } from '@/shared/api';
import { addDays, parseDate, toIsoDate, toTime } from '@/shared/dates';

import { EventResponse, ScheduleEvent, ScheduleEventType, ScheduleWeek } from './types';

const KNOWN_TYPES: ScheduleEventType[] = ['class', 'club', 'meeting', 'work', 'system'];

// The week that starts on `weekStartDate` (a Monday, "YYYY-MM-DD"), in local time.
export async function getScheduleWeek(weekStartDate: string): Promise<ScheduleWeek> {
  // Midnight local time at both ends; the backend returns events that start in [start, end).
  const start = parseDate(weekStartDate);
  const end = parseDate(addDays(weekStartDate, 7));
  const query =
    'start=' +
    encodeURIComponent(start.toISOString()) +
    '&end=' +
    encodeURIComponent(end.toISOString());

  const response: EventResponse[] = await getFromApi('/api/events?' + query);

  const events = response.map(toScheduleEvent);
  // Sort by date, then by start time. "HH:MM" strings sort correctly as text.
  events.sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime));

  return { weekStartDate, events };
}

function toScheduleEvent(event: EventResponse): ScheduleEvent {
  const startAt = new Date(event.start_at);
  const endAt = new Date(event.end_at);
  const type = KNOWN_TYPES.find((known) => known === event.event_type);
  if (!type) {
    // A new type was added to the backend; add it to ScheduleEventType too.
    console.warn(`Unknown event type "${event.event_type}", showing it as a meeting`);
  }
  const instructor = event.details.instructor_name;

  return {
    id: String(event.occurrence_id),
    type: type ?? 'meeting',
    title: event.title,
    date: toIsoDate(startAt),
    startTime: toTime(startAt),
    endTime: toTime(endAt),
    location: event.location ?? '',
    detail: typeof instructor === 'string' ? instructor : '',
  };
}
