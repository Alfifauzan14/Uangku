import React, { useCallback, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../../src/context/ThemeContext';
import { DatePickerField } from '../../src/components/DatePickerField';
import { EmptyStateView } from '../../src/components/EmptyStateView';
import { NumericCurrencyInput } from '../../src/components/NumericCurrencyInput';
import { RecurringDueBanner } from '../../src/components/RecurringDueBanner';
import { getCategories } from '../../src/db/repositories/categoryRepo';
import {
  confirmRecurringTransaction,
  createRecurringTransaction,
  deleteRecurringTransaction,
  getDueRecurringTransactions,
  getRecurringTransactions,
  skipRecurringTransaction,
  toggleRecurringActive,
  updateRecurringTransaction,
} from '../../src/db/repositories/recurringRepo';
import { metrics, radii, spacing } from '../../src/theme/spacing';
import { fontFamilies, typography } from '../../src/theme/typography';
import { formatRupiah } from '../../src/utils/currency';
import {
  formatShortDateId,
  getTodayDateString,
  isValidDateString,
} from '../../src/utils/date';
import type {
  CategoryWithCount,
  RecurringFrequency,
  RecurringTransactionWithCategory,
  TransactionType,
} from '../../src/types/models';

const FREQUENCY_OPTIONS: Array<{ key: RecurringFrequency; label: string }> = [
  { key: 'daily', label: 'Harian' },
  { key: 'weekly', label: 'Mingguan' },
  { key: 'monthly', label: 'Bulanan' },
  { key: 'yearly', label: 'Tahunan' },
];

const FREQUENCY_LABEL_MAP: Record<RecurringFrequency, string> = {
  daily: 'Harian',
  weekly: 'Mingguan',
  monthly: 'Bulanan',
  yearly: 'Tahunan',
};

export default function RecurringTransactionsScreen() {
  const { colors, categoryHues } = useAppTheme();
  const router = useRouter();

  const [items, setItems] = useState<RecurringTransactionWithCategory[]>([]);
  const [dueItems, setDueItems] = useState<RecurringTransactionWithCategory[]>([]);
  const [allCategories, setAllCategories] = useState<CategoryWithCount[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string>('');
  const [actionError, setActionError] = useState<string>('');
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [pendingCardDeleteId, setPendingCardDeleteId] = useState<number | null>(
    null
  );

  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [editingItem, setEditingItem] =
    useState<RecurringTransactionWithCategory | null>(null);
  const [type, setType] = useState<TransactionType>('expense');
  const [title, setTitle] = useState<string>('');
  const [amount, setAmount] = useState<number>(0);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [frequency, setFrequency] = useState<RecurringFrequency>('monthly');
  const [scheduleDate, setScheduleDate] = useState<string>(() =>
    getTodayDateString()
  );
  const [note, setNote] = useState<string>('');
  const [modalError, setModalError] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);
  const [confirmModalDelete, setConfirmModalDelete] = useState<boolean>(false);

  const loadData = useCallback(async () => {
    setLoadError('');
    try {
      const [templates, due, cats] = await Promise.all([
        getRecurringTransactions(),
        getDueRecurringTransactions(),
        getCategories(),
      ]);
      setItems(templates);
      setDueItems(due);
      setAllCategories(cats);
    } catch {
      setLoadError(
        'Gagal membaca jadwal transaksi berulang dari penyimpanan perangkat.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const activeCategories = useMemo(
    () => allCategories.filter((c) => c.type === type),
    [allCategories, type]
  );

  const openCreateModal = () => {
    const initialType: TransactionType = 'expense';
    const expenseCats = allCategories.filter((c) => c.type === initialType);
    setEditingItem(null);
    setType(initialType);
    setTitle('');
    setAmount(0);
    setCategoryId(expenseCats[0]?.id ?? null);
    setFrequency('monthly');
    setScheduleDate(getTodayDateString());
    setNote('');
    setModalError('');
    setConfirmModalDelete(false);
    setModalVisible(true);
  };

  const openEditModal = (item: RecurringTransactionWithCategory) => {
    setEditingItem(item);
    setType(item.type);
    setTitle(item.title);
    setAmount(item.amount);
    setCategoryId(item.category_id);
    setFrequency(item.frequency);
    setScheduleDate(item.next_due_date);
    setNote(item.note);
    setModalError('');
    setConfirmModalDelete(false);
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    setEditingItem(null);
    setModalError('');
    setConfirmModalDelete(false);
  };

  const handleSelectType = (nextType: TransactionType) => {
    setType(nextType);
    const matchingCats = allCategories.filter((c) => c.type === nextType);
    setCategoryId((prev) => {
      if (prev && matchingCats.some((c) => c.id === prev)) {
        return prev;
      }
      return matchingCats[0]?.id ?? null;
    });
    if (modalError) setModalError('');
  };

  const handleNavigateCategories = () => {
    closeModal();
    router.push('/categories');
  };

  const handleSave = async () => {
    setModalError('');
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setModalError('Judul transaksi berulang wajib diisi.');
      return;
    }
    if (amount <= 0) {
      setModalError('Masukkan nominal lebih dari Rp0.');
      return;
    }
    if (!categoryId) {
      setModalError('Pilih kategori transaksi terlebih dahulu.');
      return;
    }
    if (!isValidDateString(scheduleDate.trim())) {
      setModalError('Pilih tanggal jadwal yang valid.');
      return;
    }

    setSaving(true);
    try {
      if (editingItem) {
        await updateRecurringTransaction(editingItem.id, {
          title: trimmedTitle,
          type,
          amount,
          category_id: categoryId,
          frequency,
          next_due_date: scheduleDate.trim(),
          note: note.trim(),
          is_active: editingItem.is_active,
        });
      } else {
        await createRecurringTransaction({
          title: trimmedTitle,
          type,
          amount,
          category_id: categoryId,
          frequency,
          start_date: scheduleDate.trim(),
          note: note.trim(),
        });
      }
      closeModal();
      await loadData();
    } catch (err) {
      setModalError(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan jadwal transaksi berulang.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFromModal = async () => {
    if (!editingItem) return;
    setSaving(true);
    setModalError('');
    try {
      await deleteRecurringTransaction(editingItem.id);
      closeModal();
      await loadData();
    } catch (err) {
      setModalError(
        err instanceof Error
          ? err.message
          : 'Gagal menghapus jadwal transaksi berulang.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFromCard = async (id: number) => {
    setActionError('');
    setProcessingId(id);
    try {
      await deleteRecurringTransaction(id);
      setPendingCardDeleteId(null);
      await loadData();
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Gagal menghapus jadwal transaksi berulang.'
      );
    } finally {
      setProcessingId(null);
    }
  };

  const handleToggleActive = async (
    item: RecurringTransactionWithCategory,
    nextActive: boolean
  ) => {
    setActionError('');
    try {
      await toggleRecurringActive(item.id, nextActive);
      await loadData();
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Gagal mengubah status jadwal transaksi.'
      );
    }
  };

  const handleConfirmDue = async (item: RecurringTransactionWithCategory) => {
    setActionError('');
    setProcessingId(item.id);
    try {
      await confirmRecurringTransaction(item.id);
      await loadData();
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Gagal mencatat transaksi jatuh tempo.'
      );
    } finally {
      setProcessingId(null);
    }
  };

  const handleSkipDue = async (item: RecurringTransactionWithCategory) => {
    setActionError('');
    setProcessingId(item.id);
    try {
      await skipRecurringTransaction(item.id);
      await loadData();
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Gagal melewati transaksi jatuh tempo.'
      );
    } finally {
      setProcessingId(null);
    }
  };

  const activeCount = items.filter((item) => item.is_active === 1).length;

  return (
    <View style={[styles.screen, { backgroundColor: colors.ground }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.contentColumn}>
          <View
            testID="recurring-summary-card"
            style={[
              styles.summaryCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.summaryInfo}>
              <Text style={[typography.section, { color: colors.text }]}>
                Jadwal rutin
              </Text>
              <Text style={[typography.small, { color: colors.muted }]}>
                {activeCount} jadwal aktif dari {items.length} templat
                {dueItems.length > 0 ? ` · ${dueItems.length} jatuh tempo` : ''}
              </Text>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tambah jadwal transaksi berulang"
              testID="add-recurring-btn"
              onPress={openCreateModal}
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
                style={[
                  typography.smallMedium,
                  styles.primaryBtnText,
                  { color: colors.primaryText },
                ]}
              >
                Jadwal
              </Text>
            </Pressable>
          </View>

          {actionError ? (
            <View
              testID="recurring-action-error"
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
                {actionError}
              </Text>
            </View>
          ) : null}

          <RecurringDueBanner
            items={dueItems}
            onConfirm={handleConfirmDue}
            onSkip={handleSkipDue}
            processingId={processingId}
          />

          {loading ? (
            <View
              accessibilityLabel="Memuat jadwal transaksi berulang"
              style={styles.skeletonList}
            >
              {[1, 2].map((key) => (
                <View
                  key={key}
                  style={[
                    styles.skeletonCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.skeletonBarWide,
                      { backgroundColor: colors.raised },
                    ]}
                  />
                  <View
                    style={[
                      styles.skeletonBarNarrow,
                      { backgroundColor: colors.raised },
                    ]}
                  />
                </View>
              ))}
            </View>
          ) : loadError ? (
            <View
              testID="recurring-error-box"
              style={[
                styles.errorStateCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.dangerBorder,
                },
              ]}
            >
              <Feather name="alert-circle" size={20} color={colors.dangerText} />
              <Text style={[typography.small, { color: colors.text }]}>
                {loadError}
              </Text>
              <Pressable
                accessibilityRole="button"
                testID="recurring-retry-btn"
                onPress={loadData}
                style={({ pressed }) => [
                  styles.retryBtn,
                  {
                    backgroundColor: colors.raised,
                    borderColor: colors.control,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text style={[typography.smallMedium, { color: colors.text }]}>
                  Muat ulang
                </Text>
              </Pressable>
            </View>
          ) : items.length === 0 ? (
            <EmptyStateView
              testID="empty-recurring-view"
              iconName="repeat"
              title="Belum ada transaksi berulang"
              description="Atur jadwal rutin seperti gaji bulanan, tagihan internet, atau biaya langganan agar siap dicatat saat jatuh tempo."
              actionLabel="Buat jadwal pertama"
              onActionPress={openCreateModal}
            />
          ) : (
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeaderRow}>
                <Text style={[typography.section, { color: colors.text }]}>
                  Semua jadwal
                </Text>
                <View
                  style={[
                    styles.countPill,
                    {
                      backgroundColor: colors.raised,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={[typography.metaTabular, { color: colors.muted }]}>
                    {items.length}
                  </Text>
                </View>
              </View>

              <View style={styles.cardList}>
                {items.map((item) => {
                  const hue =
                    categoryHues[item.category_color_key] ?? categoryHues.cobalt;
                  const isActive = item.is_active === 1;
                  const isIncome = item.type === 'income';
                  const amountColor = isIncome
                    ? colors.positiveText
                    : colors.dangerText;
                  const isConfirmingDelete = pendingCardDeleteId === item.id;

                  return (
                    <View
                      key={item.id}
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
                            <View
                              style={[
                                styles.categoryBadge,
                                { backgroundColor: hue.bg },
                              ]}
                            >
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
                              <Text
                                style={[
                                  typography.meta,
                                  { color: colors.muted },
                                ]}
                              >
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

                      <View
                        style={[
                          styles.cardMetaRow,
                          { borderTopColor: colors.rule },
                        ]}
                      >
                        <Text
                          style={[typography.meta, { color: colors.muted }]}
                        >
                          Berikutnya: {formatShortDateId(item.next_due_date)}
                        </Text>

                        <View style={styles.switchWrap}>
                          <Text
                            style={[
                              typography.meta,
                              {
                                color: isActive ? colors.accent : colors.muted,
                              },
                            ]}
                          >
                            {isActive ? 'Aktif' : 'Nonaktif'}
                          </Text>
                          <Switch
                            testID={`recurring-toggle-${item.id}`}
                            value={isActive}
                            onValueChange={(val) =>
                              handleToggleActive(item, val)
                            }
                            trackColor={{
                              false: colors.control,
                              true: colors.primary,
                            }}
                            thumbColor={
                              isActive ? colors.primaryText : colors.surface
                            }
                          />
                        </View>
                      </View>

                      {!isConfirmingDelete ? (
                        <View style={styles.cardActionsRow}>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Ubah jadwal ${item.title}`}
                            testID={`recurring-edit-btn-${item.id}`}
                            onPress={() => openEditModal(item)}
                            style={({ pressed }) => [
                              styles.cardActionBtn,
                              {
                                backgroundColor: pressed
                                  ? colors.active
                                  : colors.raised,
                                borderColor: colors.border,
                              },
                            ]}
                          >
                            <Feather
                              name="edit-2"
                              size={15}
                              color={colors.text}
                            />
                            <Text
                              style={[
                                typography.smallMedium,
                                { color: colors.text },
                              ]}
                            >
                              Ubah
                            </Text>
                          </Pressable>

                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Hapus jadwal ${item.title}`}
                            testID={`recurring-delete-btn-${item.id}`}
                            onPress={() => setPendingCardDeleteId(item.id)}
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
                            <Feather
                              name="trash-2"
                              size={15}
                              color={colors.dangerPillInk}
                            />
                            <Text
                              style={[
                                typography.smallMedium,
                                { color: colors.dangerPillInk },
                              ]}
                            >
                              Hapus
                            </Text>
                          </Pressable>
                        </View>
                      ) : (
                        <View
                          style={[
                            styles.confirmBox,
                            {
                              backgroundColor: colors.ground,
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              typography.smallMedium,
                              { color: colors.text },
                            ]}
                          >
                            Hapus jadwal &quot;{item.title}&quot;?
                          </Text>
                          <View style={styles.confirmBtnRow}>
                            <Pressable
                              accessibilityRole="button"
                              testID={`recurring-cancel-delete-${item.id}`}
                              onPress={() => setPendingCardDeleteId(null)}
                              style={[
                                styles.confirmSecondaryBtn,
                                { borderColor: colors.control },
                              ]}
                            >
                              <Text
                                style={[
                                  typography.smallMedium,
                                  { color: colors.text },
                                ]}
                              >
                                Batal
                              </Text>
                            </Pressable>
                            <Pressable
                              accessibilityRole="button"
                              testID={`recurring-confirm-delete-${item.id}`}
                              disabled={processingId === item.id}
                              onPress={() => handleDeleteFromCard(item.id)}
                              style={[
                                styles.confirmDeleteBtn,
                                { backgroundColor: '#B91C1C' },
                              ]}
                            >
                              <Text
                                style={[
                                  typography.smallMedium,
                                  { color: '#FFFFFF' },
                                ]}
                              >
                                Ya, hapus
                              </Text>
                            </Pressable>
                          </View>
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeModal}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <Pressable style={styles.modalBackdrop} onPress={closeModal} />
          <View
            testID="recurring-modal"
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[typography.section, { color: colors.text }]}>
                {editingItem ? 'Ubah jadwal berulang' : 'Jadwal berulang baru'}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Tutup modal transaksi berulang"
                testID="close-recurring-modal-btn"
                onPress={closeModal}
                style={({ pressed }) => [
                  styles.modalCloseBtn,
                  {
                    backgroundColor: pressed ? colors.raised : colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Feather name="x" size={18} color={colors.text} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalScrollContent}
            >
              {modalError ? (
                <View
                  testID="recurring-modal-error"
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
                    {modalError}
                  </Text>
                </View>
              ) : null}

              <View
                style={[
                  styles.typeSegment,
                  { backgroundColor: colors.raised, borderColor: colors.border },
                ]}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: type === 'expense' }}
                  testID="recurring-type-expense"
                  onPress={() => handleSelectType('expense')}
                  style={[
                    styles.segmentBtn,
                    type === 'expense' && { backgroundColor: colors.primary },
                  ]}
                >
                  <Text
                    style={[
                      typography.smallMedium,
                      styles.segmentBtnText,
                      {
                        color:
                          type === 'expense'
                            ? colors.primaryText
                            : colors.muted,
                      },
                    ]}
                  >
                    Pengeluaran
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: type === 'income' }}
                  testID="recurring-type-income"
                  onPress={() => handleSelectType('income')}
                  style={[
                    styles.segmentBtn,
                    type === 'income' && { backgroundColor: colors.primary },
                  ]}
                >
                  <Text
                    style={[
                      typography.smallMedium,
                      styles.segmentBtnText,
                      {
                        color:
                          type === 'income' ? colors.primaryText : colors.muted,
                      },
                    ]}
                  >
                    Pemasukan
                  </Text>
                </Pressable>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[typography.smallMedium, { color: colors.text }]}>
                  Judul jadwal
                </Text>
                <TextInput
                  testID="recurring-title-input"
                  value={title}
                  onChangeText={(val) => {
                    setTitle(val);
                    if (modalError) setModalError('');
                  }}
                  placeholder={
                    type === 'expense'
                      ? 'Contoh: Tagihan Internet'
                      : 'Contoh: Gaji Bulanan'
                  }
                  placeholderTextColor={colors.faint}
                  maxLength={60}
                  style={[
                    typography.body,
                    styles.textInput,
                    {
                      backgroundColor: colors.ground,
                      borderColor: colors.control,
                      color: colors.text,
                    },
                  ]}
                />
              </View>

              <NumericCurrencyInput
                testID="recurring-amount-input"
                label="Nominal"
                value={amount}
                onChangeValue={(val) => {
                  setAmount(val);
                  if (modalError) setModalError('');
                }}
                quickAmounts={[10000, 25000, 50000, 100000]}
              />

              <View style={styles.fieldGroup}>
                <Text style={[typography.smallMedium, { color: colors.text }]}>
                  Kategori{' '}
                  {type === 'expense' ? 'pengeluaran' : 'pemasukan'}
                </Text>

                {activeCategories.length === 0 ? (
                  <View
                    testID="recurring-empty-categories-prompt"
                    style={[
                      styles.emptyCatBox,
                      {
                        backgroundColor: colors.ground,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text style={[typography.small, { color: colors.muted }]}>
                      Belum ada kategori{' '}
                      {type === 'expense' ? 'pengeluaran' : 'pemasukan'}. Buat
                      kategori dulu sebelum menjadwalkan transaksi.
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      testID="recurring-go-categories-btn"
                      onPress={handleNavigateCategories}
                      style={({ pressed }) => [
                        styles.goCategoriesBtn,
                        {
                          backgroundColor: colors.primary,
                          opacity: pressed ? 0.88 : 1,
                        },
                      ]}
                    >
                      <Feather
                        name="folder-plus"
                        size={16}
                        color={colors.primaryText}
                      />
                      <Text
                        style={[
                          typography.smallMedium,
                          styles.primaryBtnText,
                          { color: colors.primaryText },
                        ]}
                      >
                        Buat kategori
                      </Text>
                    </Pressable>
                  </View>
                ) : (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.categoryScroll}
                  >
                    {activeCategories.map((cat) => {
                      const isSelected = categoryId === cat.id;
                      const hue =
                        categoryHues[cat.color_key] ?? categoryHues.cobalt;
                      return (
                        <Pressable
                          key={cat.id}
                          accessibilityRole="button"
                          accessibilityState={{ selected: isSelected }}
                          testID={`recurring-cat-${cat.id}`}
                          onPress={() => {
                            setCategoryId(cat.id);
                            if (modalError) setModalError('');
                          }}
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
                                (cat.icon_name as keyof typeof Feather.glyphMap) ||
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
                                  : colors.text,
                              },
                            ]}
                          >
                            {cat.name}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                )}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[typography.smallMedium, { color: colors.text }]}>
                  Frekuensi pengulangan
                </Text>
                <View style={styles.freqGrid}>
                  {FREQUENCY_OPTIONS.map((opt) => {
                    const selected = frequency === opt.key;
                    return (
                      <Pressable
                        key={opt.key}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        testID={`recurring-freq-${opt.key}`}
                        onPress={() => setFrequency(opt.key)}
                        style={[
                          styles.freqPill,
                          {
                            backgroundColor: selected
                              ? colors.primary
                              : colors.raised,
                            borderColor: selected
                              ? colors.primary
                              : colors.control,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            typography.smallMedium,
                            {
                              color: selected
                                ? colors.primaryText
                                : colors.text,
                              fontFamily: selected
                                ? fontFamilies.semiBold
                                : fontFamilies.medium,
                            },
                          ]}
                        >
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <DatePickerField
                label={editingItem ? 'Jatuh tempo berikutnya' : 'Tanggal mulai'}
                showQuickChips
                value={scheduleDate}
                onChange={(val) => {
                  setScheduleDate(val);
                  if (modalError) setModalError('');
                }}
                testID="recurring-date-picker"
              />

              <View style={styles.fieldGroup}>
                <Text style={[typography.smallMedium, { color: colors.text }]}>
                  Catatan (opsional)
                </Text>
                <TextInput
                  testID="recurring-note-input"
                  value={note}
                  onChangeText={setNote}
                  placeholder="Contoh: Pembayaran otomatis awal bulan"
                  placeholderTextColor={colors.faint}
                  maxLength={200}
                  style={[
                    typography.body,
                    styles.textInput,
                    {
                      backgroundColor: colors.ground,
                      borderColor: colors.control,
                      color: colors.text,
                    },
                  ]}
                />
              </View>

              {!confirmModalDelete ? (
                <View style={styles.modalActionRow}>
                  {editingItem ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Hapus jadwal berulang"
                      testID="delete-recurring-btn"
                      disabled={saving}
                      onPress={() => setConfirmModalDelete(true)}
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
                    testID="save-recurring-btn"
                    disabled={saving}
                    onPress={handleSave}
                    style={({ pressed }) => [
                      styles.primaryBtn,
                      {
                        backgroundColor: colors.primary,
                        opacity: pressed || saving ? 0.88 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.bodyMedium,
                        styles.primaryBtnText,
                        { color: colors.primaryText },
                      ]}
                    >
                      {saving
                        ? 'Menyimpan...'
                        : editingItem
                        ? 'Simpan perubahan'
                        : 'Simpan jadwal'}
                    </Text>
                  </Pressable>
                </View>
              ) : (
                <View
                  testID="recurring-confirm-delete-box"
                  style={[
                    styles.confirmBox,
                    {
                      backgroundColor: colors.ground,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={[typography.smallMedium, { color: colors.text }]}>
                    Hapus jadwal &quot;{editingItem?.title}&quot;? Transaksi yang
                    sudah tercatat sebelumnya tidak akan ikut terhapus.
                  </Text>
                  <View style={styles.confirmBtnRow}>
                    <Pressable
                      accessibilityRole="button"
                      testID="cancel-delete-recurring-btn"
                      onPress={() => setConfirmModalDelete(false)}
                      style={[
                        styles.confirmSecondaryBtn,
                        { borderColor: colors.control },
                      ]}
                    >
                      <Text
                        style={[typography.smallMedium, { color: colors.text }]}
                      >
                        Batal
                      </Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      testID="confirm-delete-recurring-btn"
                      disabled={saving}
                      onPress={handleDeleteFromModal}
                      style={[
                        styles.confirmDeleteBtn,
                        { backgroundColor: '#B91C1C' },
                      ]}
                    >
                      <Text
                        style={[typography.smallMedium, { color: '#FFFFFF' }]}
                      >
                        {saving ? 'Menghapus...' : 'Ya, hapus'}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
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
    gap: spacing.space4,
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.space3,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.space4,
  },
  summaryInfo: {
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
  primaryBtnText: {
    fontFamily: fontFamilies.semiBold,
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
  skeletonList: {
    gap: spacing.space3,
  },
  skeletonCard: {
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.space4,
    gap: spacing.space3,
  },
  skeletonBarWide: {
    height: 20,
    width: '65%',
    borderRadius: radii.badge,
  },
  skeletonBarNarrow: {
    height: 14,
    width: '40%',
    borderRadius: radii.badge,
  },
  errorStateCard: {
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.space4,
    gap: spacing.space3,
    alignItems: 'flex-start',
  },
  retryBtn: {
    minHeight: 44,
    paddingHorizontal: spacing.space4,
    borderRadius: radii.button,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionBlock: {
    gap: spacing.space3,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.space2,
  },
  countPill: {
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
  confirmBox: {
    borderWidth: 1,
    borderRadius: radii.control,
    padding: spacing.space3,
    gap: spacing.space3,
  },
  confirmBtnRow: {
    flexDirection: 'row',
    gap: spacing.space2,
    justifyContent: 'flex-end',
  },
  confirmSecondaryBtn: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: radii.button,
    paddingHorizontal: spacing.space4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmDeleteBtn: {
    minHeight: 44,
    borderRadius: radii.button,
    paddingHorizontal: spacing.space4,
    alignItems: 'center',
    justifyContent: 'center',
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
    maxHeight: '90%',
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
  modalCloseBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalScrollContent: {
    gap: spacing.space4,
    paddingBottom: spacing.space2,
  },
  typeSegment: {
    flexDirection: 'row',
    borderRadius: radii.pill,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnText: {
    fontFamily: fontFamilies.semiBold,
  },
  fieldGroup: {
    gap: spacing.space2,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: radii.control,
    paddingHorizontal: spacing.space4,
    paddingVertical: spacing.space3,
    minHeight: metrics.secondaryButtonHeight,
  },
  emptyCatBox: {
    borderWidth: 1,
    borderRadius: radii.control,
    padding: spacing.space3,
    gap: spacing.space3,
    alignItems: 'flex-start',
  },
  goCategoriesBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.space2,
    minHeight: 44,
    paddingHorizontal: spacing.space4,
    borderRadius: radii.button,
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
  freqGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.space2,
  },
  freqPill: {
    minHeight: 44,
    paddingHorizontal: spacing.space4,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalActionRow: {
    flexDirection: 'row',
    gap: spacing.space2,
    marginTop: spacing.space1,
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
    paddingHorizontal: spacing.space4,
  },
});
