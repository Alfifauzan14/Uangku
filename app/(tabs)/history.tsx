import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Platform,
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
import { AppDialog } from '../../src/components/AppDialog';
import { EmptyStateView } from '../../src/components/EmptyStateView';
import { DropdownField } from '../../src/components/DropdownField';
import { MonthSelectorBar } from '../../src/components/MonthSelectorBar';
import { TransactionRowItem } from '../../src/components/TransactionRowItem';
import { metrics, radii, spacing } from '../../src/theme/spacing';
import { typography } from '../../src/theme/typography';
import { getCurrentMonthYear } from '../../src/utils/date';
import type {
  CategoryWithCount,
  TransactionType,
  TransactionWithCategory,
} from '../../src/types/models';

type FilterType = 'all' | TransactionType;

const TYPE_OPTIONS = [
  { key: 'all', label: 'Semua tipe', testID: 'filter-type-all' },
  { key: 'expense', label: 'Pengeluaran', testID: 'filter-type-expense' },
  { key: 'income', label: 'Pemasukan', testID: 'filter-type-income' },
];

const keyExtractor = (item: TransactionWithCategory) => String(item.id);

export default function HistoryScreen() {
  const { colors } = useAppTheme();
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
  const [dialogError, setDialogError] = useState<string>('');

  const loadCategories = useCallback(async () => {
    try {
      const list = await getCategories();
      setCategories(list);
    } catch (err) {
      setCategories([]);
      setDialogError(
        err instanceof Error
          ? err.message
          : 'Gagal memuat daftar kategori.'
      );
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
    } catch (err) {
      setTransactions([]);
      setDialogError(
        err instanceof Error
          ? err.message
          : 'Gagal memuat riwayat transaksi.'
      );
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

  const filteredCategories = useMemo(
    () =>
      selectedType === 'all'
        ? categories
        : categories.filter((c) => c.type === selectedType),
    [categories, selectedType]
  );

  const handleTransactionPress = useCallback(
    (tx: TransactionWithCategory) => {
      router.push(`/transaction/${tx.id}`);
    },
    [router]
  );

  const renderTransactionItem = useCallback(
    ({ item }: { item: TransactionWithCategory }) => (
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
          onPress={handleTransactionPress}
        />
      </View>
    ),
    [colors.border, colors.surface, handleTransactionPress]
  );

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

        <DropdownField
          testID="history-type-dropdown"
          valueLabel={
            TYPE_OPTIONS.find((option) => option.key === selectedType)
              ?.label ?? 'Semua tipe'
          }
          selectedKey={selectedType}
          options={TYPE_OPTIONS}
          modalTitle="Filter tipe transaksi"
          onSelect={(key) => handleTypeSelect(key as FilterType)}
        />

        {filteredCategories.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryScroll}
            style={styles.categoryScrollWrap}
          >
            {filteredCategories.map((c) => {
              const isSelected = selectedCategoryId === c.id;
              return (
                <Pressable
                  key={c.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  testID={`filter-cat-${c.id}`}
                  onPress={() =>
                    setSelectedCategoryId((prev) =>
                      prev === c.id ? null : c.id
                    )
                  }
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
                    numberOfLines={1}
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
        ) : null}
      </View>

      <FlatList
        testID="history-transaction-list"
        data={transactions}
        keyExtractor={keyExtractor}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        initialNumToRender={12}
        maxToRenderPerBatch={10}
        windowSize={7}
        removeClippedSubviews={Platform.OS === 'android'}
        renderItem={renderTransactionItem}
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

      <AppDialog
        visible={Boolean(dialogError)}
        testID="history-error-dialog"
        title="Gagal memuat riwayat"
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
  categoryScroll: {
    flexDirection: 'row',
    gap: spacing.space2,
    paddingRight: spacing.space4,
    alignItems: 'center',
  },
  categoryScrollWrap: {
    width: '100%',
    minWidth: 0,
  },
  catChip: {
    minHeight: metrics.minTouchTarget,
    borderWidth: 1,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.space3,
    paddingVertical: spacing.space1,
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
