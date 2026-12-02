// The Schedule tab's data, from GET /api/events. The backend answers for the current user
// (for now the default user from the root .env; see back_end/cats/users/service.py).
// `make seed-schedule` fills the database with a sample schedule.

import { getFromApi } from '@/shared/api';
import { addDays, parseDate, toIsoDate, toTime } from '@/shared/dates';

import { EventResponse, ScheduleEvent, ScheduleWeek } from './types';

// The week that starts on `weekStartDate` (a Monday, "YYYY-MM-DD"), in local time.
export async function getScheduleWeek(weekStartDate: string): Promise<ScheduleWeek> {
  // Midnight local time at both ends; the backend returns events that start in [start, end),
  // sorted by start time.
  const query = new URLSearchParams({
    start: parseDate(weekStartDate).toISOString(),
    end: parseDate(addDays(weekStartDate, 7)).toISOString(),
  });
  const response: EventResponse[] = await getFromApi(`/api/events?${query}`);

  return { weekStartDate, events: response.map(toScheduleEvent) };
}

function toScheduleEvent(event: EventResponse): ScheduleEvent {
  const startAt = new Date(event.start_at);
  const endAt = new Date(event.end_at);
  const instructor = event.details.instructor_name;

  return {
    id: String(event.occurrence_id),
    type: event.event_type,
    title: event.title,
    date: toIsoDate(startAt),
    startTime: toTime(startAt),
    endTime: toTime(endAt),
    location: event.location ?? '',
    detail: typeof instructor === 'string' ? instructor : '',
  };
}
