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
};

export type ScheduleWeek = {
  // The Monday the week starts on, "YYYY-MM-DD".
  weekStartDate: string;
  // Every event in the week, sorted by date and start time.
  events: ScheduleEvent[];
};

// One event as GET /api/events sends it.
// Keep this in sync with EventOut in back_end/cats/schemas/events.py.
// The backend stores an event as a series (what it is and how it repeats) plus one
// occurrence per meeting; this is the two combined.
export type EventResponse = {
  occurrence_id: number;
  series_id: number;
  event_type: string;
  title: string;
  location: string | null;
  // ISO 8601 with a UTC offset, e.g. "2027-01-04T15:00:00Z". Use new Date(start_at).
  start_at: string;
  end_at: string;
  status: 'scheduled' | 'cancelled';
  is_recurring: boolean;
  details: Record<string, unknown>; // type-specific fields, e.g. a class's instructor_name
};
