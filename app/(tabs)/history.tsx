import React, { useCallback, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../../src/context/ThemeContext';
import { getCategories } from '../../src/db/repositories/categoryRepo';
import { getTransactions } from '../../src/db/repositories/transactionRepo';
import { EmptyStateView } from '../../src/components/EmptyStateView';
import { MonthSelectorBar } from '../../src/components/MonthSelectorBar';
import { TransactionRowItem } from '../../src/components/TransactionRowItem';
import { metrics, radii, spacing } from '../../src/theme/spacing';
import { typography } from '../../src/theme/typography';
import { formatRupiah } from '../../src/utils/currency';
import { getCurrentMonthYear } from '../../src/utils/date';
import type {
  CategoryWithCount,
  TransactionType,
  TransactionWithCategory,
} from '../../src/types/models';

type FilterType = 'all' | TransactionType;

export default function HistoryScreen() {
  const { colors, isDark } = useAppTheme();
  const router = useRouter();

  const [monthYear, setMonthYear] = useState<string>(() =>
    getCurrentMonthYear()
  );
  const [selectedType, setSelectedType] = useState<FilterType>('all');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(
    null
  );
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [categories, setCategories] = useState<CategoryWithCount[]>([]);
  const [transactions, setTransactions] = useState<TransactionWithCategory[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const loadCategories = useCallback(async () => {
    try {
      const list = await getCategories();
      setCategories(list);
    } catch {
      setCategories([]);
    }
  }, []);

  const loadTransactionData = useCallback(async () => {
    try {
      setLoading(true);
      const list = await getTransactions({
        monthYear,
        type: selectedType,
        categoryId: selectedCategoryId,
        searchQuery: searchQuery.trim(),
      });
      setTransactions(list);
    } catch {
      setTransactions([]);
    } finally {
      setLoading(false);
    }
  }, [monthYear, selectedType, selectedCategoryId, searchQuery]);

  useFocusEffect(
    useCallback(() => {
      loadCategories();
      loadTransactionData();
    }, [loadCategories, loadTransactionData])
  );

  const totalFilteredIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalFilteredExpense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const filteredCategories =
    selectedType === 'all'
      ? categories
      : categories.filter((c) => c.type === selectedType);

  const handleTypeSelect = (type: FilterType) => {
    setSelectedType(type);
    if (selectedCategoryId) {
      const match = categories.find((c) => c.id === selectedCategoryId);
      if (type !== 'all' && match && match.type !== type) {
        setSelectedCategoryId(null);
      }
    }
  };

  const handleClearFilters = () => {
    setSelectedType('all');
    setSelectedCategoryId(null);
    setSearchQuery('');
  };

  const hasActiveFilters =
    selectedType !== 'all' || selectedCategoryId !== null || searchQuery.trim() !== '';

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeArea, { backgroundColor: colors.ground }]}
    >
      <View style={styles.header}>
        <View style={styles.headerTitleGroup}>
          <Text
            testID="history-screen-title"
            style={[typography.title, { color: colors.text }]}
          >
            Riwayat transaksi
          </Text>
          <Text style={[typography.small, { color: colors.muted }]}>
            Telusuri dan saring catatan keuangan Anda
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          testID="history-add-transaction-btn"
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

      <View style={styles.controlsSection}>
        <MonthSelectorBar
          monthYear={monthYear}
          onChangeMonthYear={setMonthYear}
        />

        <View
          style={[
            styles.searchBar,
            { backgroundColor: colors.surface, borderColor: colors.control },
          ]}
        >
          <Feather name="search" size={18} color={colors.faint} />
          <TextInput
            testID="history-search-input"
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Cari catatan atau kategori..."
            placeholderTextColor={colors.faint}
            style={[
              typography.body,
              styles.searchInput,
              { color: colors.text },
            ]}
          />
          {searchQuery ? (
            <Pressable
              accessibilityRole="button"
              testID="history-clear-search-btn"
              onPress={() => setSearchQuery('')}
              style={styles.clearBtn}
            >
              <Feather name="x" size={16} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>

        <View
          style={[
            styles.chipRow,
            { backgroundColor: colors.raised, borderColor: colors.border },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            testID="filter-type-all"
            onPress={() => handleTypeSelect('all')}
            style={[
              styles.chip,
              selectedType === 'all' && {
                backgroundColor: isDark ? colors.tabActiveBg : '#121413',
              },
            ]}
          >
            <Text
              style={[
                typography.smallMedium,
                {
                  color:
                    selectedType === 'all'
                      ? isDark
                        ? colors.tabActiveInk
                        : '#FFFFFF'
                      : colors.muted,
                },
              ]}
            >
              Semua
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            testID="filter-type-expense"
            onPress={() => handleTypeSelect('expense')}
            style={[
              styles.chip,
              selectedType === 'expense' && {
                backgroundColor: isDark ? colors.tabActiveBg : '#121413',
              },
            ]}
          >
            <Text
              style={[
                typography.smallMedium,
                {
                  color:
                    selectedType === 'expense'
                      ? isDark
                        ? colors.tabActiveInk
                        : '#FFFFFF'
                      : colors.muted,
                },
              ]}
            >
              Pengeluaran
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            testID="filter-type-income"
            onPress={() => handleTypeSelect('income')}
            style={[
              styles.chip,
              selectedType === 'income' && {
                backgroundColor: isDark ? colors.tabActiveBg : '#121413',
              },
            ]}
          >
            <Text
              style={[
                typography.smallMedium,
                {
                  color:
                    selectedType === 'income'
                      ? isDark
                        ? colors.tabActiveInk
                        : '#FFFFFF'
                      : colors.muted,
                },
              ]}
            >
              Pemasukan
            </Text>
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryScroll}
        >
          <Pressable
            accessibilityRole="button"
            testID="filter-cat-all"
            onPress={() => setSelectedCategoryId(null)}
            style={[
              styles.catChip,
              {
                backgroundColor:
                  selectedCategoryId === null
                    ? colors.primary
                    : colors.surface,
                borderColor:
                  selectedCategoryId === null ? colors.primary : colors.border,
              },
            ]}
          >
            <Text
              style={[
                typography.smallMedium,
                {
                  color:
                    selectedCategoryId === null
                      ? colors.primaryText
                      : colors.text,
                  fontWeight: selectedCategoryId === null ? '600' : '500',
                },
              ]}
            >
              Semua
            </Text>
          </Pressable>

          {filteredCategories.map((c) => {
            const isSelected = selectedCategoryId === c.id;
            return (
              <Pressable
                key={c.id}
                accessibilityRole="button"
                testID={`filter-cat-${c.id}`}
                onPress={() => setSelectedCategoryId(c.id)}
                style={[
                  styles.catChip,
                  {
                    backgroundColor: isSelected
                      ? colors.primary
                      : colors.surface,
                    borderColor: isSelected ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.smallMedium,
                    {
                      color: isSelected ? colors.primaryText : colors.text,
                      fontWeight: isSelected ? '600' : '500',
                    },
                  ]}
                >
                  {c.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View
        style={[
          styles.summaryBar,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View
          style={[
            styles.countPill,
            { backgroundColor: colors.raised },
          ]}
        >
          <Text
            testID="history-results-count"
            style={[typography.meta, { color: colors.text }]}
          >
            {transactions.length} transaksi ditemukan
          </Text>
        </View>

        <View style={styles.summaryTotals}>
          {totalFilteredIncome > 0 ? (
            <View
              style={[
                styles.totalPill,
                {
                  backgroundColor: colors.positivePillBg,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text
                style={[
                  typography.metaTabular,
                  { color: colors.positivePillInk, fontWeight: '600' },
                ]}
              >
                +{formatRupiah(totalFilteredIncome, { showPlusForIncome: false })}
              </Text>
            </View>
          ) : null}
          {totalFilteredExpense > 0 ? (
            <View
              style={[
                styles.totalPill,
                {
                  backgroundColor: colors.dangerPillBg,
                  borderColor: colors.dangerBorder,
                },
              ]}
            >
              <Text
                style={[
                  typography.metaTabular,
                  { color: colors.dangerPillInk, fontWeight: '600' },
                ]}
              >
                -{formatRupiah(totalFilteredExpense, { showMinusForExpense: false })}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      <FlatList
        testID="history-transaction-list"
        data={transactions}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <View
            testID={`history-item-${item.id}`}
            style={[
              styles.itemWrapper,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <TransactionRowItem
              transaction={item}
              showDivider={false}
              onPress={(tx) => router.push(`/transaction/${tx.id}`)}
            />
          </View>
        )}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyContainer}>
              <EmptyStateView
                testID="history-empty-view"
                iconName="search"
                title="Tidak ada transaksi yang cocok"
                description={
                  hasActiveFilters
                    ? 'Coba ubah kata kunci pencarian atau sesuaikan filter periode dan kategori.'
                    : 'Belum ada transaksi pada periode bulan ini.'
                }
                actionLabel={hasActiveFilters ? 'Reset filter' : 'Catat transaksi baru'}
                onActionPress={
                  hasActiveFilters
                    ? handleClearFilters
                    : () => router.push('/transaction/form')
                }
              />
            </View>
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.space4,
    paddingTop: spacing.space3,
    paddingBottom: spacing.space2,
    gap: spacing.space3,
  },
  headerTitleGroup: {
    flex: 1,
    gap: 2,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.space2,
    minHeight: metrics.minTouchTarget,
    paddingHorizontal: spacing.space4,
    borderRadius: radii.button,
  },
  controlsSection: {
    paddingHorizontal: spacing.space4,
    paddingBottom: spacing.space2,
    gap: spacing.space3,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.space4,
    minHeight: metrics.secondaryButtonHeight,
    gap: spacing.space2,
  },
  searchInput: {
    flex: 1,
    paddingVertical: spacing.space2,
  },
  clearBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipRow: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: radii.pill,
    padding: 4,
    gap: 4,
  },
  chip: {
    flex: 1,
    minHeight: 44,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.space2,
  },
  categoryScroll: {
    flexDirection: 'row',
    gap: spacing.space2,
    paddingVertical: spacing.space1,
    paddingRight: spacing.space4,
    alignItems: 'center',
  },
  catChip: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.space4,
    paddingVertical: spacing.space1,
  },
  summaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.space2,
    marginHorizontal: spacing.space4,
    marginBottom: spacing.space3,
    paddingHorizontal: spacing.space3,
    paddingVertical: spacing.space2,
    borderWidth: 1,
    borderRadius: radii.cardSubtle,
  },
  countPill: {
    paddingHorizontal: spacing.space3,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  summaryTotals: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.space2,
  },
  totalPill: {
    paddingHorizontal: spacing.space3,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  listContent: {
    paddingHorizontal: spacing.space4,
    paddingBottom: spacing.space8,
    gap: spacing.space2,
  },
  itemWrapper: {
    borderWidth: 1,
    borderRadius: radii.cardSubtle,
    overflow: 'hidden',
  },
  emptyContainer: {
    padding: spacing.space4,
  },
});
