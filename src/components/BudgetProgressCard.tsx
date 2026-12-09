import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../context/ThemeContext';
import { metrics, radii, spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import { formatRupiah } from '../utils/currency';
import type { BudgetStatusItem } from '../types/models';

interface BudgetProgressCardProps {
  item: BudgetStatusItem;
  onPress?: (item: BudgetStatusItem) => void;
}

export const BudgetProgressCard = React.memo(function BudgetProgressCard({
  item,
  onPress,
}: BudgetProgressCardProps) {
  const { colors, categoryHues } = useAppTheme();
  const hue = categoryHues[item.color_key] ?? categoryHues.cobalt;

  const statusMeta =
    item.status === 'overbudget'
      ? {
          label: 'Melebihi Anggaran',
          pillBg: colors.dangerPillBg,
          pillInk: colors.dangerPillInk,
          pillBorder: colors.dangerBorder,
          barColor: colors.dangerText,
          cardBorder: colors.dangerBorder,
          footerBg: colors.dangerPillBg,
        }
      : item.status === 'warning'
      ? {
          label: 'Hampir Habis',
          pillBg: colors.warningPillBg,
          pillInk: colors.warningPillInk,
          pillBorder: colors.warningPillBorder,
          barColor: colors.warningText,
          cardBorder: colors.border,
          footerBg: colors.raised,
        }
      : {
          label: 'Aman',
          pillBg: colors.accentSoft,
          pillInk: colors.accentInk,
          pillBorder: colors.border,
          barColor: colors.accent,
          cardBorder: colors.border,
          footerBg: colors.raised,
        };

  const clampedFillPercent = Math.min(100, Math.max(0, item.usage_percentage));
  const overAmount = Math.max(0, item.spent_amount - item.limit_amount);

  return (
    <Pressable
      accessibilityRole="button"
      testID={`budget-card-${item.category_id}`}
      onPress={() => onPress?.(item)}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: statusMeta.cardBorder,
        },
        pressed && { backgroundColor: colors.raised },
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.categoryGroup}>
          <View style={[styles.tile, { backgroundColor: hue.bg }]}>
            <Feather
              name={(item.icon_name as keyof typeof Feather.glyphMap) || 'tag'}
              size={20}
              color={hue.ink}
            />
          </View>
          <View style={styles.titleCol}>
            <Text
              numberOfLines={1}
              style={[typography.bodyMedium, { color: colors.text }]}
            >
              {item.category_name}
            </Text>
            <Text style={[typography.metaTabular, { color: colors.muted }]}>
              Batas: {formatRupiah(item.limit_amount)}
            </Text>
          </View>
        </View>

        <View
          testID={`budget-status-badge-${item.category_id}`}
          style={[
            styles.badge,
            {
              backgroundColor: statusMeta.pillBg,
              borderColor: statusMeta.pillBorder,
            },
          ]}
        >
          <Text style={[typography.meta, { color: statusMeta.pillInk }]}>
            {statusMeta.label}
          </Text>
        </View>
      </View>

      <View style={styles.spentHeaderRow}>
        <Text style={[typography.small, { color: colors.muted }]}>
          Terpakai
        </Text>
        <Text style={[typography.smallMedium, { color: colors.muted }]}>
          <Text
            style={[
              typography.amountRow,
              {
                color:
                  item.status === 'overbudget'
                    ? colors.dangerText
                    : colors.text,
              },
            ]}
          >
            {formatRupiah(item.spent_amount)}
          </Text>{' '}
          / {formatRupiah(item.limit_amount)}
        </Text>
      </View>

      <View style={[styles.track, { backgroundColor: colors.raised }]}>
        <View
          style={[
            styles.fill,
            {
              width: `${clampedFillPercent}%`,
              backgroundColor: statusMeta.barColor,
            },
          ]}
        />
      </View>

      <View
        style={[
          styles.bottomBar,
          { backgroundColor: statusMeta.footerBg },
        ]}
      >
        {item.status === 'overbudget' ? (
          <Text
            testID={`budget-overamount-${item.category_id}`}
            style={[typography.smallMedium, { color: colors.dangerPillInk }]}
          >
            Lebih {formatRupiah(overAmount)}
          </Text>
        ) : (
          <Text style={[typography.smallMedium, { color: colors.text }]}>
            Sisa {formatRupiah(Math.max(0, item.remaining_amount))}
          </Text>
        )}

        <Text
          style={[
            typography.metaTabular,
            {
              color:
                item.status === 'overbudget'
                  ? colors.dangerPillInk
                  : colors.muted,
            },
          ]}
        >
          {item.usage_percentage}% terpakai
        </Text>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.space4,
    gap: spacing.space3,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.space3,
  },
  categoryGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.space3,
    flex: 1,
  },
  tile: {
    width: metrics.categoryTileSize,
    height: metrics.categoryTileSize,
    borderRadius: radii.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleCol: {
    flex: 1,
    gap: 2,
  },
  badge: {
    paddingHorizontal: spacing.space3,
    paddingVertical: spacing.space1,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  spentHeaderRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.space2,
  },
  track: {
    height: 10,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radii.pill,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.space2,
    borderRadius: radii.control,
    paddingHorizontal: spacing.space3,
    paddingVertical: spacing.space2,
  },
});
