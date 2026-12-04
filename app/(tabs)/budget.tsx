import React, { useCallback, useState } from 'react';
import {
  Modal,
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
import { getCategories } from '../../src/db/repositories/categoryRepo';
import {
  deleteBudget,
  getBudgetsByMonth,
  upsertBudget,
} from '../../src/db/repositories/budgetRepo';
import { BudgetProgressCard } from '../../src/components/BudgetProgressCard';
import { EmptyStateView } from '../../src/components/EmptyStateView';
import { MonthSelectorBar } from '../../src/components/MonthSelectorBar';
import { NumericCurrencyInput } from '../../src/components/NumericCurrencyInput';
import { metrics, radii, spacing } from '../../src/theme/spacing';
import { typography } from '../../src/theme/typography';
import { formatRupiah } from '../../src/utils/currency';
import { getCurrentMonthYear } from '../../src/utils/date';
import type {
  BudgetStatusItem,
  CategoryWithCount,
} from '../../src/types/models';

export default function BudgetScreen() {
  const { colors, categoryHues } = useAppTheme();
  const router = useRouter();

  const [monthYear, setMonthYear] = useState<string>(() =>
    getCurrentMonthYear()
  );
  const [budgetItems, setBudgetItems] = useState<BudgetStatusItem[]>([]);
  const [expenseCategories, setExpenseCategories] = useState<CategoryWithCount[]>([]);
  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [editingBudget, setEditingBudget] = useState<BudgetStatusItem | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [limitAmount, setLimitAmount] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [confirmDelete, setConfirmDelete] = useState<boolean>(false);

  const loadData = useCallback(async (targetMonth: string) => {
    try {
      const [budgets, categories] = await Promise.all([
        getBudgetsByMonth(targetMonth),
        getCategories('expense'),
      ]);
      setBudgetItems(budgets);
      setExpenseCategories(categories);
    } catch {
      setBudgetItems([]);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData(monthYear);
    }, [loadData, monthYear])
  );

  const openAddModal = () => {
    setEditingBudget(null);
    setErrorMessage('');
    setConfirmDelete(false);
    // Default to first expense category without an existing budget, or first available
    const existingCategoryIds = new Set(budgetItems.map((b) => b.category_id));
    const available = expenseCategories.find((c) => !existingCategoryIds.has(c.id));
    setSelectedCategoryId(available?.id ?? expenseCategories[0]?.id ?? null);
    setLimitAmount(0);
    setModalVisible(true);
  };

  const openEditModal = (item: BudgetStatusItem) => {
    setEditingBudget(item);
    setErrorMessage('');
    setConfirmDelete(false);
    setSelectedCategoryId(item.category_id);
    setLimitAmount(item.limit_amount);
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    setEditingBudget(null);
    setConfirmDelete(false);
    setErrorMessage('');
  };

  const handleSave = async () => {
    setErrorMessage('');

    if (!selectedCategoryId) {
      setErrorMessage('Pilih kategori pengeluaran terlebih dahulu.');
      return;
    }

    if (limitAmount <= 0) {
      setErrorMessage('Masukkan batas anggaran lebih dari Rp0.');
      return;
    }

    setSubmitting(true);
    try {
      await upsertBudget(selectedCategoryId, monthYear, limitAmount);
      closeModal();
      await loadData(monthYear);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal menyimpan anggaran.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!editingBudget) return;
    setSubmitting(true);
    try {
      await deleteBudget(editingBudget.budget_id);
      closeModal();
      await loadData(monthYear);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal menghapus anggaran.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const totalBudgetLimit = budgetItems.reduce((acc, b) => acc + b.limit_amount, 0);
  const totalBudgetSpent = budgetItems.reduce((acc, b) => acc + b.spent_amount, 0);
  const overallPercentage =
    totalBudgetLimit > 0
      ? Math.round((totalBudgetSpent / totalBudgetLimit) * 1000) / 10
      : 0;
  const clampedOverallPercent = Math.min(100, Math.max(0, overallPercentage));

  const totalOverbudgetCount = budgetItems.filter(
    (b) => b.status === 'overbudget'
  ).length;
  const totalWarningCount = budgetItems.filter(
    (b) => b.status === 'warning'
  ).length;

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
          <View style={styles.header}>
            <View style={styles.headerTitleGroup}>
              <Text
                testID="budget-screen-title"
                style={[typography.title, { color: colors.text }]}
              >
                Anggaran bulanan
              </Text>
              <Text style={[typography.small, { color: colors.muted }]}>
                Kawal batas pengeluaran per kategori
              </Text>
            </View>

            <Pressable
              accessibilityRole="button"
              testID="open-add-budget-btn"
              onPress={openAddModal}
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
                Atur
              </Text>
            </Pressable>
          </View>

          <MonthSelectorBar
            monthYear={monthYear}
            onChangeMonthYear={setMonthYear}
          />

          <View
            testID="budget-overview-card"
            style={[
              styles.overviewCard,
              {
                backgroundColor: colors.heroSurface,
                borderColor: colors.heroBorder,
              },
            ]}
          >
            <View style={styles.overviewHeader}>
              <View style={styles.overviewTopRow}>
                <Text style={[typography.small, { color: colors.heroMuted }]}>
                  Total batas anggaran
                </Text>

                <View style={styles.badgeRow}>
                  {totalOverbudgetCount > 0 ? (
                    <View
                      testID="badge-total-overbudget"
                      style={[
                        styles.statusPill,
                        { backgroundColor: '#FEECEB', borderColor: '#F7C6C4' },
                      ]}
                    >
                      <Text
                        style={[
                          typography.meta,
                          { color: '#8B1515' },
                        ]}
                      >
                        {totalOverbudgetCount} Melebihi Anggaran
                      </Text>
                    </View>
                  ) : null}

                  {totalWarningCount > 0 ? (
                    <View
                      testID="badge-total-warning"
                      style={[
                        styles.statusPill,
                        { backgroundColor: '#FEF5DC', borderColor: '#F5D68A' },
                      ]}
                    >
                      <Text
                        style={[
                          typography.meta,
                          { color: '#7C3A05' },
                        ]}
                      >
                        {totalWarningCount} Peringatan
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>

              <Text
                testID="total-budget-limit"
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[typography.kpiLead, { color: colors.heroText }]}
              >
                {formatRupiah(totalBudgetLimit)}
              </Text>
            </View>

            <View
              style={[
                styles.track,
                { backgroundColor: 'rgba(18, 20, 19, 0.10)' },
              ]}
            >
              <View
                style={[
                  styles.fill,
                  {
                    width: `${clampedOverallPercent}%`,
                    backgroundColor:
                      totalBudgetSpent >= totalBudgetLimit && totalBudgetLimit > 0
                        ? '#B91C1C'
                        : overallPercentage >= 80
                        ? '#D97706'
                        : '#84CC16',
                  },
                ]}
              />
            </View>

            <View style={styles.overviewBottom}>
              <Text style={[typography.small, { color: colors.heroMuted }]}>
                Terpakai{' '}
                <Text
                  style={[typography.smallMedium, { color: colors.heroText }]}
                >
                  {formatRupiah(totalBudgetSpent)}
                </Text>{' '}
                ({overallPercentage}%)
              </Text>
              <Text style={[typography.small, { color: colors.heroMuted }]}>
                {totalBudgetSpent > totalBudgetLimit ? (
                  <Text style={{ color: '#B91C1C', fontWeight: '600' }}>
                    Kelebihan {formatRupiah(totalBudgetSpent - totalBudgetLimit)}
                  </Text>
                ) : (
                  <Text style={{ color: colors.heroText, fontWeight: '600' }}>
                    Sisa {formatRupiah(Math.max(0, totalBudgetLimit - totalBudgetSpent))}
                  </Text>
                )}
              </Text>
            </View>
          </View>

          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeaderRow}>
              <Text style={[typography.section, { color: colors.text }]}>
                Daftar progres kategori
              </Text>
              <View
                style={[
                  styles.sectionCountPill,
                  { backgroundColor: colors.raised, borderColor: colors.border },
                ]}
              >
                <Text style={[typography.metaTabular, { color: colors.muted }]}>
                  {budgetItems.length}
                </Text>
              </View>
            </View>

            {budgetItems.length === 0 ? (
              expenseCategories.length === 0 ? (
                <View
                  testID="empty-budgets-view"
                  style={[
                    styles.emptyCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.emptyIconCircle,
                      { backgroundColor: colors.accentSoft },
                    ]}
                  >
                    <Feather name="folder" size={22} color={colors.accentInk} />
                  </View>
                  <Text
                    style={[
                      typography.bodyMedium,
                      styles.emptyCenterText,
                      { color: colors.text },
                    ]}
                  >
                    Belum ada kategori pengeluaran
                  </Text>
                  <Text
                    style={[
                      typography.small,
                      styles.emptyCenterText,
                      { color: colors.muted },
                    ]}
                  >
                    Buat kategori pengeluaran terlebih dahulu sebelum menetapkan batas anggaran bulanan.
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    testID={
                      modalVisible ? undefined : 'budget-go-categories-btn'
                    }
                    onPress={() => router.push('/categories')}
                    style={({ pressed }) => [
                      styles.emptyActionBtn,
                      {
                        backgroundColor: colors.primary,
                        opacity: pressed ? 0.88 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.smallMedium,
                        { color: colors.primaryText },
                      ]}
                    >
                      Buat kategori pengeluaran
                    </Text>
                  </Pressable>
                </View>
              ) : (
                <EmptyStateView
                  testID="empty-budgets-view"
                  iconName="pie-chart"
                  title="Belum ada anggaran di bulan ini"
                  description="Tetapkan batas pengeluaran untuk kategori favorit Anda agar keuangan tetap terkendali."
                  actionLabel="Atur anggaran sekarang"
                  onActionPress={openAddModal}
                />
              )
            ) : (
              <View style={styles.cardList}>
                {budgetItems.map((item) => (
                  <BudgetProgressCard
                    key={item.budget_id}
                    item={item}
                    onPress={openEditModal}
                  />
                ))}
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={closeModal} />
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[typography.section, { color: colors.text }]}>
                {editingBudget ? 'Ubah batas anggaran' : 'Atur anggaran baru'}
              </Text>
              <Pressable
                accessibilityRole="button"
                testID="close-budget-modal-btn"
                onPress={closeModal}
                style={styles.modalCloseBtn}
              >
                <Feather name="x" size={20} color={colors.text} />
              </Pressable>
            </View>

            {errorMessage ? (
              <View
                testID="budget-modal-error"
                style={[
                  styles.errorBanner,
                  { backgroundColor: colors.dangerPillBg },
                ]}
              >
                <Feather
                  name="alert-circle"
                  size={16}
                  color={colors.dangerPillInk}
                />
                <Text
                  style={[
                    typography.smallMedium,
                    styles.errorText,
                    { color: colors.dangerPillInk },
                  ]}
                >
                  {errorMessage}
                </Text>
              </View>
            ) : null}

            <View style={styles.modalField}>
              <Text style={[typography.smallMedium, { color: colors.text }]}>
                Kategori pengeluaran
              </Text>
              {expenseCategories.length === 0 ? (
                <View
                  style={[
                    styles.modalEmptyCatBox,
                    {
                      backgroundColor: colors.raised,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={[typography.small, { color: colors.muted }]}>
                    Belum ada kategori pengeluaran. Buat kategori terlebih dahulu untuk mengatur anggaran.
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    testID="budget-go-categories-btn"
                    onPress={() => {
                      closeModal();
                      router.push('/categories');
                    }}
                    style={({ pressed }) => [
                      styles.modalGoCatBtn,
                      {
                        backgroundColor: colors.primary,
                        opacity: pressed ? 0.88 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.smallMedium,
                        { color: colors.primaryText },
                      ]}
                    >
                      Buat kategori pengeluaran
                    </Text>
                  </Pressable>
                </View>
              ) : (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.categoryScroll}
                >
                  {expenseCategories.map((c) => {
                    const isSelected = selectedCategoryId === c.id;
                    const hue =
                      categoryHues[c.color_key] ?? categoryHues.cobalt;
                    const isAlreadyAssigned =
                      !editingBudget &&
                      budgetItems.some((b) => b.category_id === c.id);

                    return (
                      <Pressable
                        key={c.id}
                        accessibilityRole="button"
                        testID={`budget-select-cat-${c.id}`}
                        onPress={() => setSelectedCategoryId(c.id)}
                        style={[
                          styles.catOptionChip,
                          {
                            backgroundColor: isSelected
                              ? colors.primary
                              : colors.ground,
                            borderColor: isSelected
                              ? colors.primary
                              : colors.border,
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.catOptionIcon,
                            { backgroundColor: hue.bg },
                          ]}
                        >
                          <Feather
                            name={
                              (c.icon_name as keyof typeof Feather.glyphMap) ||
                              'tag'
                            }
                            size={14}
                            color={hue.ink}
                          />
                        </View>
                        <Text
                          style={[
                            typography.smallMedium,
                            {
                              color: isSelected
                                ? colors.primaryText
                                : isAlreadyAssigned
                                ? colors.muted
                                : colors.text,
                            },
                          ]}
                        >
                          {c.name}
                          {isAlreadyAssigned ? ' (Sudah ada)' : ''}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              )}
            </View>

            <NumericCurrencyInput
              testID="budget-limit-input"
              label="Batas nominal bulanan"
              value={limitAmount}
              onChangeValue={(val) => {
                setLimitAmount(val);
                if (errorMessage) setErrorMessage('');
              }}
            />

            {!confirmDelete ? (
              <View style={styles.modalActionRow}>
                {editingBudget ? (
                  <Pressable
                    accessibilityRole="button"
                    testID="delete-budget-btn"
                    disabled={submitting}
                    onPress={() => setConfirmDelete(true)}
                    style={[
                      styles.deleteBtn,
                      { backgroundColor: colors.dangerPillBg },
                    ]}
                  >
                    <Feather
                      name="trash-2"
                      size={18}
                      color={colors.dangerPillInk}
                    />
                  </Pressable>
                ) : null}

                <Pressable
                  accessibilityRole="button"
                  testID="save-budget-btn"
                  disabled={submitting}
                  onPress={handleSave}
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    {
                      backgroundColor: colors.primary,
                      opacity: pressed || submitting ? 0.88 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.bodyMedium,
                      { color: colors.primaryText },
                    ]}
                  >
                    {editingBudget ? 'Simpan perubahan' : 'Tetapkan anggaran'}
                  </Text>
                </Pressable>
              </View>
            ) : (
              <View
                testID="budget-confirm-delete-box"
                style={[
                  styles.confirmBox,
                  {
                    backgroundColor: colors.ground,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text style={[typography.smallMedium, { color: colors.text }]}>
                  Hapus anggaran kategori ini?
                </Text>
                <View style={styles.confirmBtnRow}>
                  <Pressable
                    accessibilityRole="button"
                    testID="cancel-confirm-delete-budget-btn"
                    onPress={() => setConfirmDelete(false)}
                    style={[
                      styles.confirmSecondaryBtn,
                      { borderColor: colors.control },
                    ]}
                  >
                    <Text
                      style={[typography.meta, { color: colors.text }]}
                    >
                      Batal
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    testID="confirm-delete-budget-btn"
                    disabled={submitting}
                    onPress={handleDelete}
                    style={[
                      styles.confirmDeleteBtn,
                      { backgroundColor: '#B91C1C' },
                    ]}
                  >
                    <Text
                      style={[typography.meta, { color: '#FFFFFF' }]}
                    >
                      Ya, hapus
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.space4,
    paddingTop: spacing.space3,
    paddingBottom: spacing.space8,
    alignItems: 'center',
  },
  contentColumn: {
    width: '100%',
    maxWidth: 680,
    gap: spacing.space5,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  overviewCard: {
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.space5,
    gap: spacing.space4,
  },
  overviewHeader: {
    gap: spacing.space2,
  },
  overviewTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.space2,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.space2,
  },
  statusPill: {
    paddingHorizontal: spacing.space3,
    paddingVertical: spacing.space1,
    borderRadius: radii.pill,
    borderWidth: 1,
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
  overviewBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.space2,
  },
  sectionBlock: {
    gap: spacing.space3,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.space2,
  },
  sectionCountPill: {
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.space2,
    paddingVertical: 2,
    minWidth: 26,
    alignItems: 'center',
  },
  cardList: {
    gap: spacing.space3,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.space4,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
  },
  modalCard: {
    width: '100%',
    maxWidth: 480,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.space5,
    gap: spacing.space4,
    elevation: 6,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalCloseBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.space2,
    padding: spacing.space3,
    borderRadius: radii.control,
  },
  errorText: {
    flex: 1,
  },
  modalField: {
    gap: spacing.space2,
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.space6,
    alignItems: 'center',
    gap: spacing.space2,
  },
  emptyIconCircle: {
    width: 52,
    height: 52,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.space1,
  },
  emptyCenterText: {
    textAlign: 'center',
  },
  emptyActionBtn: {
    marginTop: spacing.space2,
    minHeight: metrics.secondaryButtonHeight,
    paddingHorizontal: spacing.space5,
    borderRadius: radii.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalEmptyCatBox: {
    borderWidth: 1,
    borderRadius: radii.control,
    padding: spacing.space3,
    gap: spacing.space3,
  },
  modalGoCatBtn: {
    minHeight: metrics.minTouchTarget,
    borderRadius: radii.button,
    paddingHorizontal: spacing.space4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryScroll: {
    flexDirection: 'row',
    gap: spacing.space2,
    paddingVertical: spacing.space1,
  },
  catOptionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.space2,
    borderWidth: 1,
    borderRadius: radii.control,
    paddingHorizontal: spacing.space3,
    paddingVertical: spacing.space2,
    minHeight: 44,
  },
  catOptionIcon: {
    width: 24,
    height: 24,
    borderRadius: radii.badge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalActionRow: {
    flexDirection: 'row',
    gap: spacing.space2,
    marginTop: spacing.space2,
  },
  deleteBtn: {
    width: metrics.primaryButtonHeight,
    height: metrics.primaryButtonHeight,
    borderRadius: radii.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtn: {
    flex: 1,
    minHeight: metrics.primaryButtonHeight,
    borderRadius: radii.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBox: {
    borderWidth: 1,
    borderRadius: radii.control,
    padding: spacing.space3,
    gap: spacing.space2,
  },
  confirmBtnRow: {
    flexDirection: 'row',
    gap: spacing.space2,
    justifyContent: 'flex-end',
  },
  confirmSecondaryBtn: {
    borderWidth: 1,
    borderRadius: radii.badge,
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: spacing.space3,
    paddingVertical: spacing.space2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmDeleteBtn: {
    borderRadius: radii.badge,
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: spacing.space3,
    paddingVertical: spacing.space2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
