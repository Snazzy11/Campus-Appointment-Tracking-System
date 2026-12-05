import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/shared/components/Icon';
import { ThemedText } from '@/shared/components/ThemedText';
import {
  BorderWidth,
  Opacity,
  Radius,
  Size,
  Spacing,
  type ThemeColor,
} from '@/shared/constants/theme';
import { formatTimeRange } from '@/shared/dates';
import { useTheme } from '@/shared/hooks/useTheme';

import { ScheduleEvent, ScheduleEventType } from './types';

// The color of the line on the left of each card.
const ACCENT_COLORS: Record<ScheduleEventType, ThemeColor> = {
  class: 'success',
  advising: 'primary',
  study: 'warning',
  suggestion: 'primary',
};

type ScheduleEventCardProps = {
  event: ScheduleEvent;
  // Leave out for cards that don't open anything (classes and study blocks).
  onPress?: () => void;
};

// One event in the Schedule list.
export function ScheduleEventCard({ event, onPress }: ScheduleEventCardProps) {
  const theme = useTheme();
  const accentColor = theme[ACCENT_COLORS[event.type]];
  const isSuggestion = event.type === 'suggestion';

  // Confirmed appointment cards (classes, advising, study) show the time and location; able to modify



const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: Spacing.md,
    minHeight: Size.eventCardMinHeight,
    padding: Spacing.lg,
    borderRadius: Radius.card,
  },
  accentLine: {
    width: BorderWidth.eventAccent,
    borderRadius: Radius.card,
  },
  textColumn: {
    flex: 1,
    gap: Spacing.xs,
    justifyContent: 'center',
  },
  subtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },

