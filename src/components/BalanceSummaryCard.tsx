import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../context/ThemeContext';
import { radii, spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import { formatRupiah } from '../utils/currency';

interface BalanceSummaryCardProps {
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpense: number;
  monthLabel: string;
  totalSavings?: number;
}

export function BalanceSummaryCard({
  totalBalance,
  monthlyIncome,
  monthlyExpense,
  monthLabel,
  totalSavings,
}: BalanceSummaryCardProps) {
  const { colors } = useAppTheme();

  return (
    <View
      testID="balance-summary-card"
      style={[
        styles.card,
        {
          backgroundColor: colors.heroSurface,
          borderColor: colors.heroBorder,
        },
      ]}
    >
      <View style={styles.leadSection}>
        <View style={styles.leadTopRow}>
          <Text style={[typography.small, { color: colors.heroMuted }]}>
            Total saldo aktif
          </Text>
          <View
            style={[
              styles.monthBadge,
              {
                backgroundColor: colors.primary,
              },
            ]}
          >
            <Text style={[typography.meta, { color: colors.primaryText }]}>
              {monthLabel}
            </Text>
          </View>
        </View>

        <Text
          testID="total-balance-amount"
          style={[
            typography.kpiLead,
            styles.balanceText,
            { color: colors.heroText },
          ]}
        >
          {formatRupiah(totalBalance)}
        </Text>
      </View>

      <View style={styles.summaryRow}>
        <View
          style={[
            styles.summarySubCard,
            { backgroundColor: colors.heroSubSurface },
          ]}
        >
          <View style={styles.labelRow}>
            <View
              style={[
                styles.badgeIcon,
                { backgroundColor: colors.primary },
              ]}
            >
              <Feather
                name="arrow-up"
                size={13}
                color={colors.primaryText}
              />
            </View>
            <Text
              numberOfLines={1}
              style={[typography.meta, { color: colors.heroMuted }]}
            >
              Pemasukan
            </Text>
          </View>
          <Text
            testID="monthly-income-amount"
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[
              typography.amountRow,
              styles.subAmount,
              { color: colors.heroText },
            ]}
          >
            {formatRupiah(monthlyIncome, { type: 'income' })}
          </Text>
        </View>

        <View
          style={[
            styles.summarySubCard,
            { backgroundColor: colors.heroSubSurface },
          ]}
        >
          <View style={styles.labelRow}>
            <View
              style={[
                styles.badgeIcon,
                { backgroundColor: '#FEE2E2' },
              ]}
            >
              <Feather name="arrow-down" size={13} color="#B91C1C" />
            </View>
            <Text
              numberOfLines={1}
              style={[typography.meta, { color: colors.heroMuted }]}
            >
              Pengeluaran
            </Text>
          </View>
          <Text
            testID="monthly-expense-amount"
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[
              typography.amountRow,
              styles.subAmount,
              { color: colors.heroText },
            ]}
          >
            {formatRupiah(monthlyExpense)}
          </Text>
        </View>
      </View>

      {typeof totalSavings === 'number' ? (
        <View
          style={[
            styles.savingsRow,
            { backgroundColor: colors.heroSubSurface },
          ]}
        >
          <Feather name="target" size={14} color={colors.heroMuted} />
          <Text
            testID="total-savings-amount"
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[
              typography.smallMedium,
              styles.savingsText,
              { color: colors.heroText },
            ]}
          >
            Total tabungan: {formatRupiah(totalSavings)}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.space5,
    gap: spacing.space4,
  },
  leadSection: {
    gap: spacing.space1,
  },
  leadTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.space2,
  },
  monthBadge: {
    paddingHorizontal: spacing.space3,
    paddingVertical: spacing.space1,
    borderRadius: radii.pill,
  },
  balanceText: {
    marginTop: 2,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: spacing.space3,
  },
  summarySubCard: {
    flex: 1,
    borderRadius: radii.cardSubtle,
    padding: spacing.space3,
    gap: spacing.space2,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.space2,
  },
  badgeIcon: {
    width: 24,
    height: 24,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subAmount: {
    marginTop: 2,
  },
  savingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.space2,
    borderRadius: radii.control,
    paddingHorizontal: spacing.space3,
    paddingVertical: spacing.space2,
  },
  savingsText: {
    flex: 1,
    fontVariant: ['tabular-nums'],
  },
});
