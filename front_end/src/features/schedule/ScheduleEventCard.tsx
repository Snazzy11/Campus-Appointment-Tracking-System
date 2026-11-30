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
  club: 'primary',
  meeting: 'warning',
  work: 'text',
  system: 'textSecondary',
};

type ScheduleEventCardProps = {
  event: ScheduleEvent;
  // Leave out for cards that don't open anything (none do yet).
  onPress?: () => void;
};

// One event in the Schedule list.
export function ScheduleEventCard({ event, onPress }: ScheduleEventCardProps) {
  const theme = useTheme();
  const accentColor = theme[ACCENT_COLORS[event.type]];
  // Events CATS added itself (like the welcome event) say so, the way a calendar app labels
  // holidays it added for you.
  const isSystem = event.type === 'system';

  const eyebrow = formatTimeRange(event.startTime, event.endTime);
  const subtitle = [isSystem ? 'Added by CATS' : event.detail, event.location]
    .filter((part) => part !== '')
    .join(' · ');

  const content = (
    <>
      <View style={[styles.accentLine, { backgroundColor: accentColor }]} />
      <View style={styles.textColumn}>
        <ThemedText type="eyebrow" style={{ color: accentColor }}>
          {eyebrow}
        </ThemedText>
        <ThemedText type="rowTitle">{event.title}</ThemedText>
        {(subtitle !== '' || onPress) && (
          <View style={styles.subtitleRow}>
            <ThemedText type="caption" themeColor="textSecondary">
              {subtitle}
            </ThemedText>
            {onPress && (
              <Icon name="arrowRight" color={theme.textSecondary} size={Size.iconSmall} />
            )}
          </View>
        )}
      </View>
    </>
  );

  const cardStyle = [styles.card, { backgroundColor: theme.backgroundElement }];

  if (!onPress) {
    return (
      <View
        style={cardStyle}
        accessible
        accessibilityLabel={`${eyebrow}. ${event.title}. ${subtitle}`}
      >
        {content}
      </View>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${eyebrow}. ${event.title}. ${subtitle}`}
      style={({ pressed }) => [cardStyle, pressed && { opacity: Opacity.pressed }]}
    >
      {content}
    </Pressable>
  );
}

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
    borderRadius: Radius.pill,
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
});
