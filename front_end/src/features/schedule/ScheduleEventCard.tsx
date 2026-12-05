import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/shared/components/Icon';
import { ThemedText } from '@/shared/components/ThemedText';
import { BorderWidth, Opacity, Radius, Size, Spacing, type ThemeColor } from '@/shared/constants/theme';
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
  onDetails?: () => void;
  onDelete?: () => void;
};

// One event in the Schedule list.
export function ScheduleEventCard({ event, onPress, onDetails, onDelete }: ScheduleEventCardProps) {
  const theme = useTheme();
  const accentColor = theme[ACCENT_COLORS[event.type]];
  const isSuggestion = event.type === 'suggestion';

  // Confirmed appointment cards (classes, advising, study) show the time and location; able to modify

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.backgroundElement },
      ]}
    >
      {/* Colored line on the left */}
      <View
        style={[
          styles.accentLine,
          { backgroundColor: accentColor },
        ]}
      />

      {/* Appointment information */}
      <Pressable
        style={styles.textColumn}
        onPress={onPress}
        disabled={!onPress}
      >
        <ThemedText type="rowTitle">
          {event.title}
        </ThemedText>

        <ThemedText
          type="supporting"
          themeColor="textSecondary"
        >
          {formatTimeRange(event.startTime, event.endTime)}
        </ThemedText>

        <View style={styles.subtitleRow}>
          <ThemedText
            type="supporting"
            themeColor="textSecondary"
          >
            {event.location}
          </ThemedText>
        </View>
      </Pressable>

      {/* Details and Delete buttons */}
      {!isSuggestion && (onDetails || onDelete) && (
        <View style={styles.actions}>

          {/* Details button */}
          {onDetails && (
            <Pressable
              onPress={onDetails}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.detailsButton,
                {
                  backgroundColor: theme.primary,
                  opacity: pressed
                    ? Opacity.pressed
                    : Opacity.default,
                },
              ]}
            >
              <ThemedText
                type="button"
                themeColor="onPrimary"
              >
                Details
              </ThemedText>
            </Pressable>
          )}

          {/* Trash can button */}
          {onDelete && (
            <Pressable
              onPress={onDelete}
              accessibilityRole="button"
              accessibilityLabel="Delete appointment"
              style={styles.deleteButton}
            >
              <Icon
                name="trash"
                color={theme.danger}
                size={Size.icon}
              />
            </Pressable>
          )}

        </View>
      )}

      {/* Arrow for existing clickable cards */}
      {onPress && !onDetails && !onDelete && (
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={`Open ${event.title}`}
          style={styles.deleteButton}
        >
          <Icon
            name="arrowRight"
            color={theme.primary}
          />
        </Pressable>
      )}

    </View>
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
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },

  detailsButton: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.control,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: Size.touchTargetMin,
  },

  deleteButton: {
    minWidth: Size.touchTargetMin,
    minHeight: Size.touchTargetMin,
    alignItems: 'center',
    justifyContent: 'center',
  },

});