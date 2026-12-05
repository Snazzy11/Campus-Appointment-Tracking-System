import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ActionRow } from '@/shared/components/ActionRow';
import { IconButton } from '@/shared/components/IconButton';
import { InfoNote } from '@/shared/components/InfoNote';
import { Screen } from '@/shared/components/Screen';
import { ScreenHeader } from '@/shared/components/ScreenHeader';
import { SectionHeading } from '@/shared/components/SectionHeading';
import { Skeleton } from '@/shared/components/Skeleton';
import { ThemedText } from '@/shared/components/ThemedText';
import { Radius, Spacing, TextStyles } from '@/shared/constants/theme';
import { formatLongDate } from '@/shared/dates';
import { useIsWideScreen } from '@/shared/hooks/useIsWideScreen';

import { ScheduleEventCard } from '../schedule/ScheduleEventCard';
import { ScheduleEvent } from '../schedule/types';
import { ApptDetails } from './ApptDetails';

import { getHomeSummary } from './homeService';
import { HomeSummary } from './types';

const BUTTONS: { title: string; subtitle: string; href: Href }[] = [
  {
    title: 'Schedule an appointment',
    subtitle: '',
    href: '/book-appointment',
  },
  {
    title: 'Check your schedule for this week',
    subtitle: '',
    href: '/schedule',
  },
  {
    title: 'Import your class schedule',
    subtitle: '',
    href: '/schedule',
  },
  {
    title: 'Find your classes',
    subtitle: '',
    href: '/map',
  },
];

const SCHEDULE_ROWS = [0, 1, 2, 3];
const SCHEDULE_ROW_HEIGHT = 84;

export function HomeScreen() {
  const isWide = useIsWideScreen();
  const [summary, setSummary] = useState<HomeSummary | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [selectedAppointment, setSelectedAppointment] = useState<ScheduleEvent | null>(null);

  // Adding 1 to this number makes the effect below run again, which reloads the data.
  // That is how "Try again" works.
  const [loadCount, setLoadCount] = useState(0);

  // Load once when the screen first appears.
  useEffect(() => {
    async function loadSummary() {
      try {
        const data = await getHomeSummary();
        setSummary(data);
        setStatus('ready');
      } catch {
        setStatus('error');
      }
    }

    loadSummary();
  }, [loadCount]);

  function retry() {
    setStatus('loading');
    setLoadCount(loadCount + 1);
  }

  function deleteAppointment(id: string) {
    setSummary((previous) => {
      if (!previous) {
        return previous;
      }

      return {
        ...previous,
        appointments: previous.appointments.filter((appointment) => appointment.id !== id),
      };
    });

    setSelectedAppointment(null);
  }
  return (
    <Screen width="wide" hasTabBar>
      {/* padding top should be consistent in all of the pages */}
      <View style={{ paddingTop: Spacing.xxxl }}>
        <ScreenHeader
          title="Welcome back, User!"
          action={
            <IconButton
              icon="heart"
              variant="filled"
              accessibilityLabel="Saved places"
              onPress={() => router.push('/saved-places')}
            />
          }
        />
      </View>

      {/* Wide: schedule, buttons. Phones: stacked appearance */}
      <View style={[isWide ? styles.columnsWide : styles.columns, { paddingTop: Spacing.xxxl }]}>
        {/* Today's schedule column */}
        <View style={[styles.section, isWide && styles.scheduleColumn]}>
          <ThemedText type="bodyBold" style={TextStyles.subtitle}>
            Today’s schedule
            {status === 'ready' && summary && (
              <ThemedText type="body" style={TextStyles.button}>
                {'  '}({formatLongDate(summary.today)})
              </ThemedText>
            )}
          </ThemedText>

          {/* Makes skeleton copies of the schedule based on figma layout */}
          {status === 'loading' &&
            SCHEDULE_ROWS.map((i) => (
              <Skeleton key={i} height={SCHEDULE_ROW_HEIGHT} borderRadius={Radius.card} />
            ))}

          {status === 'error' && (
            <InfoNote
              variant="error"
              title="Today’s plan didn’t load"
              message="Your shortcuts still work."
              actionLabel="Try again"
              onAction={retry}
            />
          )}

          {/* Displays today's appointments */}
          {status === 'ready' &&
            summary &&
            summary.appointments.map((appointment) => (
              <ScheduleEventCard
                key={appointment.id}
                event={appointment}
                onDetails={() => setSelectedAppointment(appointment)}
                onDelete={() => deleteAppointment(appointment.id)}
              />
            ))}

          {/* Displays a message when there are no appointments */}
          {status === 'ready' && summary && summary.appointments.length === 0 && (
            <ThemedText type="supporting">You have no appointments scheduled for today.</ThemedText>
          )}
        </View>

        {/* Buttons for other actions you can do on the app: scheduling appointments, checking schedule for the whole week, checking the map, and maybe uploading schedule, etc */}
        <View style={[styles.section, isWide && styles.column]}>
          <SectionHeading title="What do you need today?" />
          {BUTTONS.map((action) => (
            <ActionRow
              key={action.title}
              title={action.title}
              onPress={() => router.push(action.href)}
            />
          ))}
        </View>
      </View>

      <ApptDetails
        appointment={selectedAppointment}
        onClose={() => setSelectedAppointment(null)}
        onDelete={() => {
          if (selectedAppointment) {
            deleteAppointment(selectedAppointment.id);
          }
        }}
        onLocation={() => {
          setSelectedAppointment(null);
          router.push('/map');
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  columns: {
    gap: Spacing.xl,
  },

  columnsWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.xl,
  },

  column: {
    flex: 1,
  },

  section: {
    gap: Spacing.md,
  },

  scheduleColumn: {
    flex: 1.5,
  },
});
