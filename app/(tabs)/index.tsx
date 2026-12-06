import React, { useCallback, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../../src/context/ThemeContext';
import {
  getMonthlySummary,
  getMonthlyTrend,
} from '../../src/db/repositories/reportRepo';
import {
  confirmRecurringTransaction,
  getDueRecurringTransactions,
  skipRecurringTransaction,
} from '../../src/db/repositories/recurringRepo';
import { getTransactions } from '../../src/db/repositories/transactionRepo';
import { AppDialog } from '../../src/components/AppDialog';
import { BalanceSummaryCard } from '../../src/components/BalanceSummaryCard';
import { CategoryDonutChart } from '../../src/components/CategoryDonutChart';
import { EmptyStateView } from '../../src/components/EmptyStateView';
import { MonthSelectorBar } from '../../src/components/MonthSelectorBar';
import { MonthlyTrendChart } from '../../src/components/MonthlyTrendChart';
import { RecurringDueBanner } from '../../src/components/RecurringDueBanner';
import { TransactionRowItem } from '../../src/components/TransactionRowItem';
import { metrics, radii, spacing } from '../../src/theme/spacing';
import { typography } from '../../src/theme/typography';
import {
  formatMonthYearLabel,
  getCurrentMonthYear,
} from '../../src/utils/date';
import type {
  MonthlySummary,
  MonthlyTrendPoint,
  RecurringTransactionWithCategory,
  TransactionWithCategory,
} from '../../src/types/models';

export default function HomeScreen() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const [monthYear, setMonthYear] = useState<string>(() =>
    getCurrentMonthYear()
  );
  const [summary, setSummary] = useState<MonthlySummary>({
    month_year: monthYear,
    total_balance: 0,
    total_savings: 0,
    monthly_income: 0,
    monthly_expense: 0,
    monthly_net: 0,
    expense_breakdown: [],
  });
  const [trendPoints, setTrendPoints] = useState<MonthlyTrendPoint[]>([]);
  const [dueRecurring, setDueRecurring] = useState<
    RecurringTransactionWithCategory[]
  >([]);
  const [processingRecurringId, setProcessingRecurringId] = useState<
    number | null
  >(null);
  const [recentTransactions, setRecentTransactions] = useState<
    TransactionWithCategory[]
  >([]);
  const [dialogError, setDialogError] = useState<string>('');

  const loadDashboardData = useCallback(async (targetMonth: string) => {
    try {
      const [summaryData, trendData, txList, dueList] = await Promise.all([
        getMonthlySummary(targetMonth),
        getMonthlyTrend(targetMonth, 6),
        getTransactions({ monthYear: targetMonth, limit: 5 }),
        getDueRecurringTransactions(),
      ]);
      setSummary(summaryData);
      setTrendPoints(trendData);
      setRecentTransactions(txList);
      setDueRecurring(dueList);
    } catch (err) {
      setDialogError(
        err instanceof Error
          ? err.message
          : 'Gagal memuat ringkasan keuangan dari penyimpanan.'
      );
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDashboardData(monthYear);
    }, [loadDashboardData, monthYear])
  );

  const handleChangeMonth = (nextMonth: string) => {
    setMonthYear(nextMonth);
    loadDashboardData(nextMonth);
  };

  const handleConfirmRecurring = async (
    item: RecurringTransactionWithCategory
  ) => {
    setProcessingRecurringId(item.id);
    try {
      await confirmRecurringTransaction(item.id);
      await loadDashboardData(monthYear);
    } catch (err) {
      setDialogError(
        err instanceof Error
          ? err.message
          : 'Gagal mencatat transaksi berulang.'
      );
    } finally {
      setProcessingRecurringId(null);
    }
  };

  const handleSkipRecurring = async (
    item: RecurringTransactionWithCategory
  ) => {
    setProcessingRecurringId(item.id);
    try {
      await skipRecurringTransaction(item.id);
      await loadDashboardData(monthYear);
    } catch (err) {
      setDialogError(
        err instanceof Error
          ? err.message
          : 'Gagal melewati jadwal transaksi berulang.'
      );
    } finally {
      setProcessingRecurringId(null);
    }
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeArea, { backgroundColor: colors.ground }]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.contentColumn}>
          <View style={styles.headerRow}>
            <View style={styles.headerTitleGroup}>
              <Text
                testID="home-header-title"
                style={[typography.title, { color: colors.text }]}
              >
                Uangku
              </Text>
              <Text style={[typography.small, { color: colors.muted }]}>
                Catatan keuangan & anggaran bulanan
              </Text>
            </View>
          </View>

          <View style={styles.controlRow}>
            <View style={styles.monthSelectorWrap}>
              <MonthSelectorBar
                monthYear={monthYear}
                onChangeMonthYear={handleChangeMonth}
              />
            </View>

            <Pressable
              accessibilityRole="button"
              testID="home-add-transaction-btn"
              onPress={() => router.push('/transaction/form')}
              style={({ pressed }) => [
                styles.addButton,
                {
                  backgroundColor: colors.primary,
                  opacity: pressed ? 0.88 : 1,
                },
              ]}
            >
              <Feather name="plus" size={18} color={colors.primaryText} />
              <Text
                style={[typography.smallMedium, { color: colors.primaryText }]}
              >
                Catat
              </Text>
            </Pressable>
          </View>

          <BalanceSummaryCard
            totalBalance={summary.total_balance}
            monthlyIncome={summary.monthly_income}
            monthlyExpense={summary.monthly_expense}
            monthLabel={formatMonthYearLabel(monthYear)}
            totalSavings={summary.total_savings}
          />

          <RecurringDueBanner
            items={dueRecurring}
            onConfirm={handleConfirmRecurring}
            onSkip={handleSkipRecurring}
            onManage={() => router.push('/recurring')}
            processingId={processingRecurringId}
          />

          <View style={styles.shortcutRow}>
            <Pressable
              accessibilityRole="button"
              testID="home-shortcut-savings"
              onPress={() => router.push('/(tabs)/savings')}
              style={({ pressed }) => [
                styles.shortcutCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <View
                style={[
                  styles.shortcutIconBox,
                  { backgroundColor: colors.accentSoft },
                ]}
              >
                <Feather name="target" size={16} color={colors.accentInk} />
              </View>
              <View style={styles.shortcutInfo}>
                <Text
                  numberOfLines={1}
                  style={[typography.smallMedium, { color: colors.text }]}
                >
                  Tabungan
                </Text>
                <Text
                  numberOfLines={1}
                  style={[typography.meta, { color: colors.muted }]}
                >
                  Target dana
                </Text>
              </View>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              testID="home-shortcut-recurring"
              onPress={() => router.push('/recurring')}
              style={({ pressed }) => [
                styles.shortcutCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <View
                style={[
                  styles.shortcutIconBox,
                  { backgroundColor: colors.raised },
                ]}
              >
                <Feather name="repeat" size={16} color={colors.accent} />
              </View>
              <View style={styles.shortcutInfo}>
                <Text
                  numberOfLines={1}
                  style={[typography.smallMedium, { color: colors.text }]}
                >
                  Berulang
                </Text>
                <Text
                  numberOfLines={1}
                  style={[typography.meta, { color: colors.muted }]}
                >
                  {dueRecurring.length > 0
                    ? `${dueRecurring.length} jatuh tempo`
                    : 'Jadwal rutin'}
                </Text>
              </View>
            </Pressable>
          </View>

          <CategoryDonutChart
            items={summary.expense_breakdown}
            totalExpense={summary.monthly_expense}
          />

          <MonthlyTrendChart
            points={trendPoints}
            selectedMonthYear={monthYear}
          />

          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeaderRow}>
              <Text style={[typography.section, { color: colors.text }]}>
                Transaksi terbaru
              </Text>

              <Pressable
                accessibilityRole="button"
                testID="home-view-all-history-btn"
                onPress={() => router.push('/(tabs)/history')}
                style={styles.linkTouch}
              >
                <Text
                  style={[typography.smallMedium, { color: colors.accent }]}
                >
                  Lihat semua
                </Text>
              </Pressable>
            </View>

            {recentTransactions.length === 0 ? (
              <EmptyStateView
                testID="home-empty-transactions"
                iconName="file-text"
                title="Belum ada catatan bulan ini"
                description="Mulai catat pemasukan atau pengeluaran harian Anda agar saldo selalu terpantau."
                actionLabel="Catat transaksi pertama"
                onActionPress={() => router.push('/transaction/form')}
              />
            ) : (
              <View
                style={[
                  styles.listCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                {recentTransactions.map((item, idx) => (
                  <TransactionRowItem
                    key={item.id}
                    transaction={item}
                    showDivider={idx < recentTransactions.length - 1}
                    onPress={(tx) => router.push(`/transaction/${tx.id}`)}
                  />
                ))}
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      <AppDialog
        visible={Boolean(dialogError)}
        testID="home-error-dialog"
        title="Terjadi kendala"
        message={dialogError}
        icon="alert-circle"
        tone="danger"
        onConfirm={() => setDialogError('')}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.space4,
    paddingTop: spacing.space4,
    paddingBottom: spacing.space8,
    alignItems: 'center',
  },
  contentColumn: {
    width: '100%',
    maxWidth: 680,
    gap: spacing.space5,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.space3,
  },
  headerTitleGroup: {
    flex: 1,
    gap: 2,
  },
  controlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.space3,
  },
  monthSelectorWrap: {
    flex: 1,
    minWidth: 0,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.space1,
    minHeight: metrics.minTouchTarget,
    paddingHorizontal: spacing.space5,
    borderRadius: radii.pill,
  },
  sectionBlock: {
    gap: spacing.space3,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  linkTouch: {
    minHeight: 44,
    justifyContent: 'center',
    paddingVertical: spacing.space1,
    paddingHorizontal: spacing.space2,
  },
  listCard: {
    borderWidth: 1,
    borderRadius: radii.card,
    overflow: 'hidden',
  },
  shortcutRow: {
    flexDirection: 'row',
    gap: spacing.space3,
  },
  shortcutCard: {
    flex: 1,
    minWidth: 0,
    minHeight: metrics.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.space3,
    borderWidth: 1,
    borderRadius: radii.cardSubtle,
    paddingHorizontal: spacing.space3,
    paddingVertical: spacing.space3,
  },
  shortcutIconBox: {
    width: 34,
    height: 34,
    borderRadius: radii.control,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  shortcutInfo: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
});
