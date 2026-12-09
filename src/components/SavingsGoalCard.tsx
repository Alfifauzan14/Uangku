import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../context/ThemeContext';
import { metrics, radii, spacing } from '../theme/spacing';
import { fontFamilies, typography } from '../theme/typography';
import { formatRupiah } from '../utils/currency';
import { formatShortDateId, isValidDateString } from '../utils/date';
import type { SavingsGoal } from '../types/models';

export interface SavingsGoalCardProps {
  goal: SavingsGoal;
  onDeposit: (goal: SavingsGoal) => void;
  onWithdraw: (goal: SavingsGoal) => void;
  onEdit: (goal: SavingsGoal) => void;
}

export const SavingsGoalCard = React.memo(function SavingsGoalCard({
  goal,
  onDeposit,
  onWithdraw,
  onEdit,
}: SavingsGoalCardProps) {
  const { colors, categoryHues } = useAppTheme();
  const hue = categoryHues[goal.color_key] ?? categoryHues.green;

  const isDeductingBalance = goal.default_affect_balance === 1;
  const rawPercentage =
    goal.target_amount > 0
      ? Math.round((goal.current_amount / goal.target_amount) * 100)
      : 0;
  const clampedFillPercent = Math.min(100, Math.max(0, rawPercentage));
  const isCompleted =
    goal.target_amount > 0 && goal.current_amount >= goal.target_amount;
  const remainingAmount = Math.max(0, goal.target_amount - goal.current_amount);
  const canWithdraw = goal.current_amount > 0;
  const hasDeadline = Boolean(goal.deadline && isValidDateString(goal.deadline));

  return (
    <View
      testID={`savings-goal-card-${goal.id}`}
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Ubah target tabungan ${goal.name}`}
        testID={`savings-edit-btn-${goal.id}`}
        onPress={() => onEdit(goal)}
        style={({ pressed }) => [
          styles.topPressable,
          pressed && { opacity: 0.85 },
        ]}
      >
        <View style={styles.topRow}>
          <View style={styles.titleGroup}>
            <View style={[styles.tile, { backgroundColor: hue.bg }]}>
              <Feather
                name={(goal.icon_name as keyof typeof Feather.glyphMap) || 'target'}
                size={20}
                color={hue.ink}
              />
            </View>
            <View style={styles.titleCol}>
              <Text
                numberOfLines={1}
                style={[typography.bodyMedium, { color: colors.text }]}
              >
                {goal.name}
              </Text>
              <View style={styles.metaRow}>
                <View
                  style={[
                    styles.modePill,
                    {
                      backgroundColor: isDeductingBalance
                        ? colors.accentSoft
                        : colors.raised,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.meta,
                      {
                        color: isDeductingBalance
                          ? colors.accentInk
                          : colors.muted,
                      },
                    ]}
                  >
                    {isDeductingBalance ? 'Potong Saldo' : 'Terpisah'}
                  </Text>
                </View>
                {hasDeadline && goal.deadline ? (
                  <Text
                    numberOfLines={1}
                    style={[typography.meta, { color: colors.muted }]}
                  >
                    {formatShortDateId(goal.deadline)}
                  </Text>
                ) : null}
              </View>
            </View>
          </View>

          <View
            style={[
              styles.editIconWrap,
              {
                backgroundColor: colors.raised,
                borderColor: colors.border,
              },
            ]}
          >
            <Feather name="edit-2" size={15} color={colors.muted} />
          </View>
        </View>
      </Pressable>

      <View style={styles.amountHeaderRow}>
        <Text style={[typography.smallMedium, { color: colors.muted }]}>
          <Text style={[typography.amountRow, { color: colors.text }]}>
            {formatRupiah(goal.current_amount)}
          </Text>{' '}
          / {formatRupiah(goal.target_amount)}
        </Text>
        <Text
          testID={`savings-goal-percent-${goal.id}`}
          style={[
            typography.metaTabular,
            {
              color: isCompleted ? colors.positiveText : colors.muted,
              fontFamily: fontFamilies.semiBold,
            },
          ]}
        >
          {rawPercentage}%
        </Text>
      </View>

      <View style={[styles.track, { backgroundColor: colors.raised }]}>
        {clampedFillPercent > 0 ? (
          <View
            style={[
              styles.fill,
              {
                width: `${clampedFillPercent}%`,
                backgroundColor: isCompleted ? colors.positiveText : hue.chart,
              },
            ]}
          />
        ) : null}
      </View>

      <Text style={[typography.metaTabular, { color: isCompleted ? colors.positiveText : colors.muted }]}>
        {isCompleted
          ? 'Target tabungan tercapai'
          : `Kurang ${formatRupiah(remainingAmount)} lagi`}
      </Text>

      <View style={styles.actionsRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Setor ke ${goal.name}`}
          testID={`savings-deposit-btn-${goal.id}`}
          onPress={() => onDeposit(goal)}
          style={({ pressed }) => [
            styles.actionButton,
            {
              backgroundColor: colors.primary,
              borderColor: colors.primary,
              opacity: pressed ? 0.88 : 1,
            },
          ]}
        >
          <Feather name="plus" size={16} color={colors.primaryText} />
          <Text
            style={[
              typography.smallMedium,
              styles.primaryBtnText,
              { color: colors.primaryText },
            ]}
          >
            Setor
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Tarik dari ${goal.name}`}
          accessibilityState={{ disabled: !canWithdraw }}
          disabled={!canWithdraw}
          testID={`savings-withdraw-btn-${goal.id}`}
          onPress={() => onWithdraw(goal)}
          style={({ pressed }) => [
            styles.actionButton,
            {
              backgroundColor: !canWithdraw
                ? colors.raised
                : pressed
                ? colors.active
                : colors.surface,
              borderColor: !canWithdraw ? colors.border : colors.control,
            },
          ]}
        >
          <Feather
            name="minus"
            size={16}
            color={canWithdraw ? colors.text : colors.muted}
          />
          <Text
            style={[
              typography.smallMedium,
              { color: canWithdraw ? colors.text : colors.muted },
            ]}
          >
            Tarik
          </Text>
        </Pressable>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.space4,
    gap: spacing.space3,
  },
  topPressable: {
    borderRadius: radii.control,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.space3,
  },
  titleGroup: {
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
    flexShrink: 0,
  },
  titleCol: {
    flex: 1,
    gap: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.space2,
  },
  modePill: {
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.space2,
    paddingVertical: 2,
  },
  editIconWrap: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  amountHeaderRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.space2,
  },
  track: {
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 5,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.space2,
    marginTop: 2,
  },
  actionButton: {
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
  primaryBtnText: {
    fontFamily: fontFamilies.semiBold,
  },
});
