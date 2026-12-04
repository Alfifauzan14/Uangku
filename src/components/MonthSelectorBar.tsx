import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../context/ThemeContext';
import { metrics, radii, spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import { formatMonthYearLabel, shiftMonthYear } from '../utils/date';

interface MonthSelectorBarProps {
  monthYear: string;
  onChangeMonthYear: (nextMonthYear: string) => void;
}

export function MonthSelectorBar({
  monthYear,
  onChangeMonthYear,
}: MonthSelectorBarProps) {
  const { colors } = useAppTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Bulan sebelumnya"
        testID="month-prev-btn"
        onPress={() => onChangeMonthYear(shiftMonthYear(monthYear, -1))}
        style={({ pressed }) => [
          styles.iconButton,
          { backgroundColor: pressed ? colors.raised : 'transparent' },
        ]}
      >
        <Feather name="chevron-left" size={18} color={colors.text} />
      </Pressable>

      <View style={styles.centerLabelRow}>
        <Feather name="calendar" size={15} color={colors.accent} />
        <Text
          testID="month-selector-label"
          numberOfLines={1}
          style={[typography.smallMedium, { color: colors.text }]}
        >
          {formatMonthYearLabel(monthYear)}
        </Text>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Bulan berikutnya"
        testID="month-next-btn"
        onPress={() => onChangeMonthYear(shiftMonthYear(monthYear, 1))}
        style={({ pressed }) => [
          styles.iconButton,
          { backgroundColor: pressed ? colors.raised : 'transparent' },
        ]}
      >
        <Feather name="chevron-right" size={18} color={colors.text} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.space1,
    paddingVertical: 3,
    minHeight: metrics.minTouchTarget,
  },
  centerLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.space2,
    flex: 1,
    paddingHorizontal: spacing.space1,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
