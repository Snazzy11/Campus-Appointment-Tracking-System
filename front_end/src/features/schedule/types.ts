// Data for the Schedule tab, from GET /api/events (see scheduleService.ts).

// The event_type values the backend sends (EventType in back_end/cats/database/models/event.py).
// class:   a course, green line
// club:    a student organization meeting, maroon line
// meeting: a one-off meeting, gold line
// work:    a work shift, dark line
// system:  added by CATS itself (like the welcome event), muted line and "Added by CATS"
export type ScheduleEventType = 'class' | 'club' | 'meeting' | 'work' | 'system';

export type ScheduleEvent = {
  id: string;
  type: ScheduleEventType;
  title: string;
  date: string; // "YYYY-MM-DD", local time
  startTime: string; // "HH:MM", 24-hour, local time
  endTime: string; // "HH:MM", 24-hour, local time
  location: string; // "" when there is none
  // Short text before the location, e.g. the instructor's name. "" when there is none.
  detail: string;
  person?: string; // optional, for appointments
};

export type ScheduleWeek = {
  // The Monday the week starts on, "YYYY-MM-DD".
  weekStartDate: string;
  // Every event in the week, sorted by date and start time.
  events: ScheduleEvent[];
};

// One event as GET /api/events sends it.
// Keep this in sync with EventOut in back_end/cats/schemas/events.py.
export type EventResponse = {
  occurrence_id: number;
  series_id: number;
  event_type: ScheduleEventType;
  title: string;
  location: string | null;
  start_at: string; // ISO 8601 with an offset
  end_at: string;
  status: 'scheduled' | 'cancelled';
  is_recurring: boolean;
  details: Record<string, unknown>;
};

// What POST /api/events/import sends back: class titles by what happened to them.
// Keep this in sync with ScheduleImportOut in back_end/cats/schemas/events.py.
export type ScheduleImportResponse = {
  added: string[];
  already_added: string[];
  no_meeting_times: string[]; // online asynchronous classes
};
