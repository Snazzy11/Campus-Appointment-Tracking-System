import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ActionRow } from '@/shared/components/ActionRow';
import { HeroCard } from '@/shared/components/HeroCard';
import { Icon } from '@/shared/components/Icon';
import { IconButton } from '@/shared/components/IconButton';
import { InfoNote } from '@/shared/components/InfoNote';
import { Screen } from '@/shared/components/Screen';
import { ScreenHeader } from '@/shared/components/ScreenHeader';
import { SectionHeading } from '@/shared/components/SectionHeading';
import { Skeleton } from '@/shared/components/Skeleton';
import { ThemedText } from '@/shared/components/ThemedText';
import { Opacity, Radius, Size, Spacing, TextStyles } from '@/shared/constants/theme';
import { formatLongDate } from '@/shared/dates';
import { useIsWideScreen } from '@/shared/hooks/useIsWideScreen';
import { useTheme } from '@/shared/hooks/useTheme';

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
const TALL_CARD_MIN_HEIGHT = 700;

export function HomeScreen() {
  const theme = useTheme();
  const isWide = useIsWideScreen();
  const [summary, setSummary] = useState<HomeSummary | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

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

  return (
    <Screen width='wide' hasTabBar >
      {/* padding top should be consistent in all of the pages */}
      <View style={{paddingTop: Spacing.xxxl}} > 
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
      <View style={[isWide ? styles.columnsWide : styles.columns, {paddingTop: Spacing.xxxl}]}>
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

          {/* TODO: Gets schedule through the database here and maps out today's schedule */}
          {status === 'ready' &&
            SCHEDULE_ROWS.map((i) => (
              <View
                key={i}
                style={[styles.scheduleRow, { backgroundColor: theme.backgroundSelected }]}
              />
            ))}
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
  callout: {
    gap: Spacing.xs,
    padding: Spacing.lg,
    borderRadius: Radius.card,
  },
  calloutLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  scheduleRow: {
    height: SCHEDULE_ROW_HEIGHT,
    borderRadius: Radius.card,
  },
  scheduleColumn: {
    flex: 1.5,
  },
});
