import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../context/ThemeContext';
import { metrics, radii, spacing } from '../theme/spacing';
import { fontFamilies, typography } from '../theme/typography';
import { formatRupiah } from '../utils/currency';
import { formatShortDateId } from '../utils/date';
import type { RecurringTransactionWithCategory } from '../types/models';

export interface RecurringDueBannerProps {
  items: RecurringTransactionWithCategory[];
  onConfirm: (item: RecurringTransactionWithCategory) => void;
  onSkip: (item: RecurringTransactionWithCategory) => void;
  onManage?: () => void;
  processingId?: number | null;
}

export function RecurringDueBanner({
  items,
  onConfirm,
  onSkip,
  onManage,
  processingId = null,
}: RecurringDueBannerProps) {
  const { colors, categoryHues } = useAppTheme();

  if (items.length === 0) {
    return null;
  }

  const isAnyProcessing = processingId !== null && processingId !== undefined;

  return (
    <View
      testID="recurring-due-banner"
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Text style={[typography.section, { color: colors.text }]}>
            Jadwal jatuh tempo
          </Text>
          <View
            testID="recurring-due-count-badge"
            style={[
              styles.countBadge,
              {
                backgroundColor: colors.warningPillBg,
                borderColor: colors.warningPillBorder,
              },
            ]}
          >
            <Text
              style={[
                typography.metaTabular,
                { color: colors.warningPillInk, fontFamily: fontFamilies.semiBold },
              ]}
            >
              {items.length}
            </Text>
          </View>
        </View>

        {onManage ? (
          <Pressable
            accessibilityRole="button"
            testID="recurring-manage-btn"
            onPress={onManage}
            style={({ pressed }) => [
              styles.manageBtn,
              pressed && { opacity: 0.75 },
            ]}
          >
            <Text style={[typography.smallMedium, { color: colors.accent }]}>
              Kelola
            </Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.list}>
        {items.map((item, idx) => {
          const hue =
            categoryHues[item.category_color_key] ?? categoryHues.cobalt;
          const isIncome = item.type === 'income';
          const amountColor = isIncome
            ? colors.positiveText
            : colors.dangerText;
          const isItemProcessing = processingId === item.id;
          const showDivider = idx < items.length - 1;

          return (
            <View
              key={item.id}
              testID={`recurring-due-item-${item.id}`}
              style={[
                styles.itemBlock,
                showDivider && {
                  borderBottomWidth: 1,
                  borderBottomColor: colors.rule,
                  paddingBottom: spacing.space3,
                },
              ]}
            >
              <View style={styles.itemTopRow}>
                <View style={[styles.tile, { backgroundColor: hue.bg }]}>
                  <Feather
                    name={
                      (item.category_icon_name as keyof typeof Feather.glyphMap) ||
                      'repeat'
                    }
                    size={18}
                    color={hue.ink}
                  />
                </View>

                <View style={styles.itemInfo}>
                  <Text
                    numberOfLines={1}
                    style={[typography.bodyMedium, { color: colors.text }]}
                  >
                    {item.title}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[typography.meta, { color: colors.muted }]}
                  >
                    {item.category_name} · {formatShortDateId(item.next_due_date)}
                  </Text>
                </View>

                <Text
                  testID={`recurring-due-amount-${item.id}`}
                  style={[
                    typography.amountRow,
                    styles.amountText,
                    { color: amountColor },
                  ]}
                >
                  {formatRupiah(item.amount, {
                    type: item.type,
                    showPlusForIncome: true,
                    showMinusForExpense: true,
                  })}
                </Text>
              </View>

              <View style={styles.actionsRow}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Catat ${item.title}`}
                  accessibilityState={{ disabled: isAnyProcessing }}
                  disabled={isAnyProcessing}
                  testID={`recurring-confirm-btn-${item.id}`}
                  onPress={() => onConfirm(item)}
                  style={({ pressed }) => [
                    styles.actionBtn,
                    {
                      backgroundColor: isAnyProcessing
                        ? colors.raised
                        : colors.primary,
                      borderColor: isAnyProcessing
                        ? colors.border
                        : colors.primary,
                      opacity: pressed ? 0.88 : 1,
                    },
                  ]}
                >
                  {isItemProcessing ? (
                    <ActivityIndicator
                      size="small"
                      color={colors.primaryText}
                    />
                  ) : (
                    <Feather
                      name="check"
                      size={16}
                      color={isAnyProcessing ? colors.muted : colors.primaryText}
                    />
                  )}
                  <Text
                    style={[
                      typography.smallMedium,
                      styles.confirmText,
                      {
                        color: isAnyProcessing
                          ? colors.muted
                          : colors.primaryText,
                      },
                    ]}
                  >
                    {isItemProcessing ? 'Mencatat...' : 'Catat'}
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Lewati ${item.title}`}
                  accessibilityState={{ disabled: isAnyProcessing }}
                  disabled={isAnyProcessing}
                  testID={`recurring-skip-btn-${item.id}`}
                  onPress={() => onSkip(item)}
                  style={({ pressed }) => [
                    styles.actionBtn,
                    {
                      backgroundColor: isAnyProcessing
                        ? colors.raised
                        : pressed
                        ? colors.active
                        : colors.surface,
                      borderColor: isAnyProcessing
                        ? colors.border
                        : colors.control,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.smallMedium,
                      { color: isAnyProcessing ? colors.muted : colors.text },
                    ]}
                  >
                    Lewati
                  </Text>
                </Pressable>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.space4,
    gap: spacing.space3,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.space2,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.space2,
    flex: 1,
  },
  countBadge: {
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.space2,
    paddingVertical: 2,
    minWidth: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  manageBtn: {
    minHeight: 44,
    paddingHorizontal: spacing.space2,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  list: {
    gap: spacing.space3,
  },
  itemBlock: {
    gap: spacing.space3,
  },
  itemTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.space3,
  },
  tile: {
    width: metrics.categoryTileSize,
    height: metrics.categoryTileSize,
    borderRadius: radii.control,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  itemInfo: {
    flex: 1,
    gap: 2,
  },
  amountText: {
    textAlign: 'right',
    flexShrink: 0,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.space2,
  },
  actionBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: radii.button,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: spacing.space3,
  },
  confirmText: {
    fontFamily: fontFamilies.semiBold,
  },
});
