import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../context/ThemeContext';
import { metrics, radii, spacing } from '../theme/spacing';
import { fontFamilies, typography } from '../theme/typography';
import {
  formatMonthYearLabel,
  formatShortDateId,
  getCurrentMonthYear,
  getTodayDateString,
  isValidDateString,
  shiftMonthYear,
} from '../utils/date';

export interface DatePickerFieldProps {
  value: string;
  onChange: (dateStr: string) => void;
  label?: string;
  placeholder?: string;
  showQuickChips?: boolean;
  allowClear?: boolean;
  errorMessage?: string;
  testID?: string;
}

const WEEKDAY_HEADERS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function getYesterdayDateString(): string {
  const dt = new Date();
  dt.setDate(dt.getDate() - 1);
  return getTodayDateString(dt);
}

function buildCalendarWeeks(monthYear: string): Array<Array<string | null>> {
  const [yearStr, monthStr] = monthYear.split('-');
  const year = Number.parseInt(yearStr, 10);
  const monthIndex = Number.parseInt(monthStr, 10) - 1;

  if (Number.isNaN(year) || Number.isNaN(monthIndex)) {
    return [];
  }

  const firstWeekday = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  const cells: Array<string | null> = [];
  for (let i = 0; i < firstWeekday; i += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    const paddedMonth = String(monthIndex + 1).padStart(2, '0');
    const paddedDay = String(day).padStart(2, '0');
    cells.push(`${yearStr}-${paddedMonth}-${paddedDay}`);
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  const weeks: Array<Array<string | null>> = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }
  return weeks;
}

export function DatePickerField({
  value,
  onChange,
  label,
  placeholder = 'Pilih tanggal',
  showQuickChips = false,
  allowClear = false,
  errorMessage,
  testID = 'date-picker-field',
}: DatePickerFieldProps) {
  const { colors } = useAppTheme();
  const [modalVisible, setModalVisible] = useState(false);
  const [viewMonthYear, setViewMonthYear] = useState<string>(() =>
    isValidDateString(value) ? value.slice(0, 7) : getCurrentMonthYear()
  );

  const todayStr = getTodayDateString();
  const yesterdayStr = getYesterdayDateString();
  const hasValidValue = isValidDateString(value);

  const weeks = useMemo(
    () => buildCalendarWeeks(viewMonthYear),
    [viewMonthYear]
  );

  const openModal = () => {
    setViewMonthYear(
      isValidDateString(value) ? value.slice(0, 7) : getCurrentMonthYear()
    );
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
  };

  const handleSelectDay = (dateStr: string) => {
    onChange(dateStr);
    closeModal();
  };

  const handleClear = () => {
    onChange('');
    closeModal();
  };

  return (
    <View style={styles.wrapper}>
      {label ? (
        <Text style={[typography.smallMedium, { color: colors.text }]}>
          {label}
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          label
            ? `${label}: ${hasValidValue ? formatShortDateId(value) : placeholder}`
            : hasValidValue
            ? formatShortDateId(value)
            : placeholder
        }
        testID={testID}
        onPress={openModal}
        style={({ pressed }) => [
          styles.fieldBox,
          {
            backgroundColor: pressed ? colors.raised : colors.surface,
            borderColor: errorMessage ? colors.dangerText : colors.control,
          },
        ]}
      >
        <Text
          numberOfLines={1}
          style={[
            typography.bodyMedium,
            styles.fieldValue,
            { color: hasValidValue ? colors.text : colors.faint },
          ]}
        >
          {hasValidValue ? formatShortDateId(value) : placeholder}
        </Text>
        <Feather name="calendar" size={18} color={colors.accent} />
      </Pressable>

      {showQuickChips ? (
        <View style={styles.chipRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: value === todayStr }}
            testID={`${testID}-today-chip`}
            onPress={() => onChange(todayStr)}
            style={({ pressed }) => [
              styles.quickChip,
              {
                backgroundColor:
                  value === todayStr
                    ? colors.primary
                    : pressed
                    ? colors.active
                    : colors.raised,
                borderColor:
                  value === todayStr ? colors.primary : colors.control,
              },
            ]}
          >
            <Text
              style={[
                typography.smallMedium,
                {
                  color:
                    value === todayStr ? colors.primaryText : colors.text,
                  fontFamily:
                    value === todayStr
                      ? fontFamilies.semiBold
                      : fontFamilies.medium,
                },
              ]}
            >
              Hari ini
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: value === yesterdayStr }}
            testID={`${testID}-yesterday-chip`}
            onPress={() => onChange(yesterdayStr)}
            style={({ pressed }) => [
              styles.quickChip,
              {
                backgroundColor:
                  value === yesterdayStr
                    ? colors.primary
                    : pressed
                    ? colors.active
                    : colors.raised,
                borderColor:
                  value === yesterdayStr ? colors.primary : colors.control,
              },
            ]}
          >
            <Text
              style={[
                typography.smallMedium,
                {
                  color:
                    value === yesterdayStr ? colors.primaryText : colors.text,
                  fontFamily:
                    value === yesterdayStr
                      ? fontFamilies.semiBold
                      : fontFamilies.medium,
                },
              ]}
            >
              Kemarin
            </Text>
          </Pressable>

          {allowClear && Boolean(value) ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Hapus tanggal"
              testID={`${testID}-clear-chip`}
              onPress={() => onChange('')}
              style={({ pressed }) => [
                styles.quickChip,
                {
                  backgroundColor: pressed ? colors.raised : colors.surface,
                  borderColor: colors.control,
                },
              ]}
            >
              <Feather name="x" size={14} color={colors.muted} />
              <Text style={[typography.smallMedium, { color: colors.muted }]}>
                Hapus
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {errorMessage ? (
        <Text
          testID={`${testID}-error`}
          style={[typography.meta, { color: colors.dangerText }]}
        >
          {errorMessage}
        </Text>
      ) : null}

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tutup kalender"
            style={StyleSheet.absoluteFill}
            onPress={closeModal}
          />

          <View
            testID={`${testID}-modal`}
            style={[
              styles.modalCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[typography.section, { color: colors.text }]}>
                {label || 'Pilih tanggal'}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Tutup kalender"
                testID={`${testID}-modal-close`}
                onPress={closeModal}
                style={({ pressed }) => [
                  styles.closeBtn,
                  {
                    backgroundColor: pressed ? colors.raised : colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Feather name="x" size={18} color={colors.text} />
              </Pressable>
            </View>

            <View
              style={[
                styles.monthNav,
                {
                  backgroundColor: colors.raised,
                  borderColor: colors.border,
                },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Bulan sebelumnya"
                testID={`${testID}-prev-month`}
                onPress={() =>
                  setViewMonthYear((prev) => shiftMonthYear(prev, -1))
                }
                style={({ pressed }) => [
                  styles.monthNavBtn,
                  { backgroundColor: pressed ? colors.active : 'transparent' },
                ]}
              >
                <Feather name="chevron-left" size={18} color={colors.text} />
              </Pressable>

              <Text
                testID={`${testID}-month-label`}
                style={[typography.bodyMedium, { color: colors.text }]}
              >
                {formatMonthYearLabel(viewMonthYear)}
              </Text>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Bulan berikutnya"
                testID={`${testID}-next-month`}
                onPress={() =>
                  setViewMonthYear((prev) => shiftMonthYear(prev, 1))
                }
                style={({ pressed }) => [
                  styles.monthNavBtn,
                  { backgroundColor: pressed ? colors.active : 'transparent' },
                ]}
              >
                <Feather name="chevron-right" size={18} color={colors.text} />
              </Pressable>
            </View>

            <View style={styles.weekdayRow}>
              {WEEKDAY_HEADERS.map((dayName) => (
                <View key={dayName} style={styles.weekdayCell}>
                  <Text style={[typography.meta, { color: colors.muted }]}>
                    {dayName}
                  </Text>
                </View>
              ))}
            </View>

            <View style={styles.calendarGrid}>
              {weeks.map((week, weekIdx) => (
                <View key={`week-${weekIdx}`} style={styles.weekRow}>
                  {week.map((dateStr, dayIdx) => {
                    if (!dateStr) {
                      return (
                        <View
                          key={`empty-${weekIdx}-${dayIdx}`}
                          style={styles.dayCellSpacer}
                        />
                      );
                    }

                    const dayNumber = Number.parseInt(dateStr.split('-')[2], 10);
                    const isSelected = dateStr === value;
                    const isToday = dateStr === todayStr;

                    return (
                      <Pressable
                        key={dateStr}
                        accessibilityRole="button"
                        accessibilityLabel={formatShortDateId(dateStr)}
                        accessibilityState={{ selected: isSelected }}
                        testID={`${testID}-day-${dateStr}`}
                        onPress={() => handleSelectDay(dateStr)}
                        style={({ pressed }) => [
                          styles.dayCell,
                          {
                            backgroundColor: isSelected
                              ? colors.primary
                              : pressed
                              ? colors.active
                              : 'transparent',
                            borderWidth: isToday && !isSelected ? 1.5 : 0,
                            borderColor:
                              isToday && !isSelected
                                ? colors.accent
                                : 'transparent',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            typography.smallMedium,
                            styles.dayNumberText,
                            {
                              color: isSelected
                                ? colors.primaryText
                                : isToday
                                ? colors.accent
                                : colors.text,
                              fontFamily: isSelected
                                ? fontFamilies.semiBold
                                : fontFamilies.medium,
                            },
                          ]}
                        >
                          {dayNumber}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </View>

            <View style={styles.modalFooter}>
              <Pressable
                accessibilityRole="button"
                testID={`${testID}-modal-today`}
                onPress={() => handleSelectDay(todayStr)}
                style={({ pressed }) => [
                  styles.footerButton,
                  {
                    backgroundColor: pressed ? colors.active : colors.raised,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text style={[typography.smallMedium, { color: colors.text }]}>
                  Hari ini
                </Text>
              </Pressable>

              {allowClear && Boolean(value) ? (
                <Pressable
                  accessibilityRole="button"
                  testID={`${testID}-modal-clear`}
                  onPress={handleClear}
                  style={({ pressed }) => [
                    styles.footerButton,
                    {
                      backgroundColor: pressed
                        ? colors.dangerPillBg
                        : colors.surface,
                      borderColor: colors.control,
                    },
                  ]}
                >
                  <Text
                    style={[typography.smallMedium, { color: colors.dangerText }]}
                  >
                    Hapus
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.space2,
  },
  fieldBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: metrics.minTouchTarget,
    borderWidth: 1,
    borderRadius: radii.control,
    paddingHorizontal: spacing.space4,
    paddingVertical: spacing.space3,
    gap: spacing.space3,
  },
  fieldValue: {
    flex: 1,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.space2,
  },
  quickChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: spacing.space4,
    borderRadius: radii.pill,
    borderWidth: 1,
    gap: spacing.space1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(12, 14, 13, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.space4,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.space5,
    gap: spacing.space3,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.space2,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: radii.pill,
    padding: 4,
    minHeight: metrics.minTouchTarget,
  },
  monthNavBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekdayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.space1,
  },
  weekdayCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.space1,
  },
  calendarGrid: {
    gap: spacing.space1,
  },
  weekRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  dayCellSpacer: {
    flex: 1,
    minHeight: 44,
  },
  dayCell: {
    flex: 1,
    minHeight: 44,
    borderRadius: radii.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNumberText: {
    fontVariant: ['tabular-nums'],
  },
  modalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: spacing.space2,
    marginTop: spacing.space1,
  },
  footerButton: {
    minHeight: 44,
    paddingHorizontal: spacing.space4,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
