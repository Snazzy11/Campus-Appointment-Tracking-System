import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { type ReactNode, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ApiError } from '@/shared/api';
import { IconButton } from '@/shared/components/IconButton';
import { InfoNote } from '@/shared/components/InfoNote';
import { Screen } from '@/shared/components/Screen';
import { ScreenHeader } from '@/shared/components/ScreenHeader';
import { SectionHeading } from '@/shared/components/SectionHeading';
import { Skeleton } from '@/shared/components/Skeleton';
import { StatePanel } from '@/shared/components/StatePanel';
import { ThemedText } from '@/shared/components/ThemedText';
import { Radius, Size, Spacing } from '@/shared/constants/theme';
import { addDays, formatLongDate, formatMonthAndYear, startOfWeek, today } from '@/shared/dates';

import { ScheduleEventCard } from './ScheduleEventCard';
import { getScheduleWeek, uploadSchedule } from './scheduleService';
import { ScheduleImportResponse, ScheduleWeek } from './types';
import { WeekStrip } from './WeekStrip';

// Figma: "CATS · My schedule" (node 67:47)
export function ScheduleScreen() {
  // The selected day is kept in the URL ("/schedule?date=2026-11-18"). That way other screens
  // can open a specific day, and the day stays selected when you switch tabs and come back.
  // With no (or a malformed) date in the URL, today is selected.
  const params = useLocalSearchParams<{ date?: string }>();
  const selectedDate =
    params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : today();
  const weekStartDate = startOfWeek(selectedDate);

  const [week, setWeek] = useState<ScheduleWeek | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  // Bumped by "Try again" to run the load below again.
  const [attempt, setAttempt] = useState(0);

  // Reload every time the tab is shown, a different week is picked, or "Try again" is pressed.
  // The old events stay on screen while the new ones load.
  const isFocused = useIsFocused();
  useEffect(() => {
    if (!isFocused) return;
    // Set when the week changes or the tab loses focus, so a late response is dropped.
    let stale = false;
    getScheduleWeek(weekStartDate)
      .then((data) => {
        if (stale) return;
        setWeek(data);
        setStatus('ready');
      })
      .catch(() => {
        if (!stale) setStatus('error');
      });
    return () => {
      stale = true;
    };
  }, [isFocused, weekStartDate, attempt]);

  function retry() {
    setStatus('loading');
    setAttempt((n) => n + 1);
  }

  const [uploading, setUploading] = useState(false);
  const [uploadNote, setUploadNote] = useState<{ message: string; isError: boolean } | null>(null);

  async function upload() {
    setUploading(true);
    setUploadNote(null);
    try {
      const result = await uploadSchedule();
      if (result) {
        setUploadNote({ message: describeImport(result), isError: false });
        setAttempt((n) => n + 1);
      }
    } catch (error) {
      const message =
        error instanceof ApiError && error.detail
          ? error.detail
          : 'The upload failed. Check your connection and try again.';
      setUploadNote({ message, isError: true });
    } finally {
      setUploading(false);
    }
  }

  const uploadButton = (
    <IconButton
      icon="upload"
      variant="filled"
      accessibilityLabel="Upload class schedule"
      onPress={upload}
      disabled={uploading}
    />
  );

  const uploadResult = uploadNote && (
    <InfoNote
      variant={uploadNote.isError ? 'error' : 'neutral'}
      message={uploadNote.message}
      actionLabel="Dismiss"
      onAction={() => setUploadNote(null)}
    />
  );

  function selectDate(date: string) {
    router.setParams({ date });
  }

  // Moves to the same weekday in the week before (-7) or after (7).
  function changeWeek(days: number) {
    setStatus('loading');
    selectDate(addDays(selectedDate, days));
  }

  // The 7 days of the week strip.
  const days: string[] = [];
  for (let i = 0; i < 7; i++) {
    days.push(addDays(weekStartDate, i));
  }

  const weekNavigation = (
    <View style={styles.monthRow}>
      <ThemedText type="eyebrow" themeColor="primary" style={styles.monthLabel}>
        {formatMonthAndYear(selectedDate).toUpperCase()}
      </ThemedText>
      <IconButton
        icon="chevronLeft"
        accessibilityLabel="Previous week"
        onPress={() => changeWeek(-7)}
      />
      <IconButton
        icon="chevronRight"
        accessibilityLabel="Next week"
        onPress={() => changeWeek(7)}
      />
    </View>
  );

  // Nothing loaded for this week yet: the first load, or a different week was just picked.
  if (!week || week.weekStartDate !== weekStartDate) {
    return (
      <Screen hasTabBar>
        <Header action={uploadButton} />
        {uploadResult}
        <View style={styles.list}>
          {weekNavigation}
          {status === 'error' ? (
            <StatePanel
              variant="error"
              title="Your schedule didn’t load"
              message="Check your connection and try again."
              actionLabel="Try again"
              onAction={retry}
            />
          ) : (
            <>
              <Skeleton height={Size.dateCellMinHeight} borderRadius={Radius.dateCell} />
              <Skeleton height={Size.eventCardMinHeight} />
              <Skeleton height={Size.eventCardMinHeight} />
            </>
          )}
        </View>
      </Screen>
    );
  }

  const eventsForDay = week.events.filter((event) => event.date === selectedDate);

  return (
    <Screen hasTabBar>
      <Header action={uploadButton} />
      {uploadResult}

      <View style={styles.list}>
        {weekNavigation}
        <WeekStrip days={days} selectedDate={selectedDate} onSelectDate={selectDate} />
      </View>

      <View style={styles.list}>
        <SectionHeading title={formatLongDate(selectedDate)} />

        {/* A reload failed, but we still have the last events we loaded, so keep showing them. */}
        {status === 'error' && (
          <InfoNote
            variant="error"
            message="We couldn’t refresh your schedule. These events may be out of date."
            actionLabel="Try again"
            onAction={retry}
          />
        )}

        {eventsForDay.length === 0 ? (
          <StatePanel
            variant="empty"
            title="Nothing scheduled for this day"
            message="Enjoy the free time, or book an advising appointment."
            actionLabel="Book appointment"
            onAction={() => router.push('/book-appointment')}
          />
        ) : (
          eventsForDay.map((event) => <ScheduleEventCard key={event.id} event={event} />)
        )}
      </View>
    </Screen>
  );
}

// The title block. Kept separate because it shows in every state of the screen.
function Header({ action }: { action: ReactNode }) {
  return (
    <ScreenHeader
      eyebrow="CATS / CAMPUS COMPANION"
      title="My schedule"
      subtitle="One place for your campus day."
      action={action}
    />
  );
}

// e.g. "Added 2 classes. 3 online classes have no meeting times, so they weren't added."
function describeImport(result: ScheduleImportResponse): string {
  const parts: string[] = [];
  if (result.added.length > 0) {
    parts.push(`Added ${plural(result.added.length, 'class', 'classes')}.`);
  }
  if (result.already_added.length > 0) {
    parts.push(
      `${plural(result.already_added.length, 'class was', 'classes were')} already on your schedule.`,
    );
  }
  if (result.no_meeting_times.length > 0) {
    parts.push(
      `${plural(result.no_meeting_times.length, 'online class has', 'online classes have')} no meeting times, so ${result.no_meeting_times.length === 1 ? 'it wasn’t' : 'they weren’t'} added.`,
    );
  }
  return parts.length > 0 ? parts.join(' ') : 'No classes were found in that file.';
}

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

const styles = StyleSheet.create({
  list: {
    gap: Spacing.md,
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  monthLabel: {
    flex: 1,
  },
});
