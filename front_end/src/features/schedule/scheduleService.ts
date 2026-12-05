// The Schedule tab's data, from GET /api/events. The backend answers for the current user
// (for now the default user from the root .env; see back_end/cats/users/service.py).
// `make seed-schedule` fills the database with a sample schedule.

import * as DocumentPicker from 'expo-document-picker';

import { ApiError, getFromApi, postFormToApi, USE_BUNDLED_DATA } from '@/shared/api';
import { addDays, formatWeekday, parseDate, toIsoDate, toTime } from '@/shared/dates';

import defaultSchedule from './defaultSchedule.json';
import {
  EventResponse,
  ScheduleEvent,
  ScheduleEventType,
  ScheduleImportResponse,
  ScheduleWeek,
} from './types';

// The week that starts on `weekStartDate` (a Monday, "YYYY-MM-DD"), in local time.
export async function getScheduleWeek(weekStartDate: string): Promise<ScheduleWeek> {
  if (USE_BUNDLED_DATA) return { weekStartDate, events: bundledWeek(weekStartDate) };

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

// The bundled sample schedule (data/schedule_info.json) as the week's meetings, sorted like the
// backend's. Every entry repeats weekly, so the same classes show up in every week.
function bundledWeek(weekStartDate: string): ScheduleEvent[] {
  const days = [0, 1, 2, 3, 4, 5, 6].map((offset) => addDays(weekStartDate, offset));
  return days.flatMap((date) =>
    defaultSchedule
      .filter((entry) => entry.days_of_week.includes(formatWeekday(date)))
      .map((entry, index) => {
        const [hours, minutes] = entry.start_time.split(':').map(Number);
        const start = parseDate(date);
        start.setHours(hours, minutes);
        const end = new Date(start.getTime() + entry.length * 60_000);
        return {
          id: `${date}-${index}`,
          type: entry.tag as ScheduleEventType,
          title: entry.title,
          date,
          startTime: toTime(start),
          endTime: toTime(end),
          location: entry.location,
          detail: entry.tag === 'class' ? entry.with_who : '',
        };
      })
      .sort((a, b) => a.startTime.localeCompare(b.startTime)),
  );
}

// Asks the student for their Course Schedule PDF and adds its classes to their calendar.
// Returns null if they closed the picker without choosing a file.
export async function uploadSchedule(): Promise<ScheduleImportResponse | null> {
  if (USE_BUNDLED_DATA) {
    throw new ApiError(
      'Schedule upload needs the backend',
      "Uploading a schedule isn't available in this version of the app yet.",
    );
  }
  const picked = await DocumentPicker.getDocumentAsync({ type: 'application/pdf' });
  if (picked.canceled) return null;
  const asset = picked.assets[0];

  const form = new FormData();
  if (asset.file) {
    // Web gives us a real File.
    form.append('file', asset.file);
  } else {
    // React Native uploads a file from its uri when given this shape instead of a Blob.
    form.append('file', {
      uri: asset.uri,
      name: asset.name,
      type: asset.mimeType ?? 'application/pdf',
    } as unknown as Blob);
  }
  return await postFormToApi('/api/events/import', form);
}
