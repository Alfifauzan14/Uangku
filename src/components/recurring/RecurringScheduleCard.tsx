import React from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../../context/ThemeContext';
import { metrics, radii, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { formatRupiah } from '../../utils/currency';
import { formatShortDateId } from '../../utils/date';
import type {
  RecurringFrequency,
  RecurringTransactionWithCategory,
} from '../../types/models';

export const FREQUENCY_LABEL_MAP: Record<RecurringFrequency, string> = {
  daily: 'Harian',
  weekly: 'Mingguan',
  monthly: 'Bulanan',
  yearly: 'Tahunan',
};

interface RecurringScheduleCardProps {
  item: RecurringTransactionWithCategory;
  onToggleActive: (
    item: RecurringTransactionWithCategory,
    nextActive: boolean
  ) => void;
  onEdit: (item: RecurringTransactionWithCategory) => void;
  onRequestDelete: (id: number) => void;
}

export function RecurringScheduleCard({
  item,
  onToggleActive,
  onEdit,
  onRequestDelete,
}: RecurringScheduleCardProps) {
  const { colors, categoryHues } = useAppTheme();
  const hue = categoryHues[item.category_color_key] ?? categoryHues.cobalt;
  const isActive = item.is_active === 1;
  const isIncome = item.type === 'income';
  const amountColor = isIncome ? colors.positiveText : colors.dangerText;

  return (
    <View
      testID={`recurring-card-${item.id}`}
      style={[
        styles.templateCard,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          opacity: isActive ? 1 : 0.78,
        },
      ]}
    >
      <View style={styles.cardTopRow}>
        <View style={[styles.tile, { backgroundColor: hue.bg }]}>
          <Feather
            name={
              (item.category_icon_name as keyof typeof Feather.glyphMap) ||
              'repeat'
            }
            size={20}
            color={hue.ink}
          />
        </View>

        <View style={styles.cardInfo}>
          <Text
            numberOfLines={1}
            style={[typography.bodyMedium, { color: colors.text }]}
          >
            {item.title}
          </Text>

          <View style={styles.badgeRow}>
            <View style={[styles.categoryBadge, { backgroundColor: hue.bg }]}>
              <Text
                numberOfLines={1}
                style={[typography.meta, { color: hue.ink }]}
              >
                {item.category_name}
              </Text>
            </View>
            <View
              style={[
                styles.freqBadge,
                {
                  backgroundColor: colors.raised,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[typography.meta, { color: colors.muted }]}>
                {FREQUENCY_LABEL_MAP[item.frequency]}
              </Text>
            </View>
          </View>
        </View>

        <Text
          numberOfLines={1}
          style={[
            typography.amountRow,
            styles.cardAmount,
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

      <View style={[styles.cardMetaRow, { borderTopColor: colors.rule }]}>
        <Text style={[typography.meta, { color: colors.muted }]}>
          Berikutnya: {formatShortDateId(item.next_due_date)}
        </Text>

        <View style={styles.switchWrap}>
          <Text
            style={[
              typography.meta,
              { color: isActive ? colors.accent : colors.muted },
            ]}
          >
            {isActive ? 'Aktif' : 'Nonaktif'}
          </Text>
          <Switch
            testID={`recurring-toggle-${item.id}`}
            value={isActive}
            onValueChange={(val) => onToggleActive(item, val)}
            trackColor={{
              false: colors.control,
              true: colors.primary,
            }}
            thumbColor={isActive ? colors.primaryText : colors.surface}
          />
        </View>
      </View>

      <View style={styles.cardActionsRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Ubah jadwal ${item.title}`}
          testID={`recurring-edit-btn-${item.id}`}
          onPress={() => onEdit(item)}
          style={({ pressed }) => [
            styles.cardActionBtn,
            {
              backgroundColor: pressed ? colors.active : colors.raised,
              borderColor: colors.border,
            },
          ]}
        >
          <Feather name="edit-2" size={15} color={colors.text} />
          <Text style={[typography.smallMedium, { color: colors.text }]}>
            Ubah
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Hapus jadwal ${item.title}`}
          testID={`recurring-delete-btn-${item.id}`}
          onPress={() => onRequestDelete(item.id)}
          style={({ pressed }) => [
            styles.cardActionBtn,
            {
              backgroundColor: pressed
                ? colors.dangerBorder
                : colors.dangerPillBg,
              borderColor: colors.dangerBorder,
            },
          ]}
        >
          <Feather name="trash-2" size={15} color={colors.dangerPillInk} />
          <Text
            style={[typography.smallMedium, { color: colors.dangerPillInk }]}
          >
            Hapus
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  templateCard: {
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.space4,
    gap: spacing.space3,
  },
  cardTopRow: {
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
  cardInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.space1,
  },
  categoryBadge: {
    borderRadius: radii.pill,
    paddingHorizontal: spacing.space2,
    paddingVertical: 2,
  },
  freqBadge: {
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.space2,
    paddingVertical: 2,
  },
  cardAmount: {
    textAlign: 'right',
    flexShrink: 0,
  },
  cardMetaRow: {
    borderTopWidth: 1,
    paddingTop: spacing.space2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.space2,
  },
  switchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.space2,
  },
  cardActionsRow: {
    flexDirection: 'row',
    gap: spacing.space2,
  },
  cardActionBtn: {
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
});
