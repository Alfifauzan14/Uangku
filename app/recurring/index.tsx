import React, { useCallback, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../../src/context/ThemeContext';
import { AppDialog } from '../../src/components/AppDialog';
import { EmptyStateView } from '../../src/components/EmptyStateView';
import { RecurringDueBanner } from '../../src/components/RecurringDueBanner';
import { RecurringFormModal } from '../../src/components/recurring/RecurringFormModal';
import { RecurringScheduleCard } from '../../src/components/recurring/RecurringScheduleCard';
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
import { getTodayDateString, isValidDateString } from '../../src/utils/date';
import type {
  CategoryWithCount,
  RecurringFrequency,
  RecurringTransactionWithCategory,
  TransactionType,
} from '../../src/types/models';

export default function RecurringTransactionsScreen() {
  const { colors } = useAppTheme();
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

  const selectedCategory =
    activeCategories.find((c) => c.id === categoryId) ?? null;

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
                {items.map((item) => (
                  <RecurringScheduleCard
                    key={item.id}
                    item={item}
                    onToggleActive={handleToggleActive}
                    onEdit={openEditModal}
                    onRequestDelete={setPendingCardDeleteId}
                  />
                ))}
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      <RecurringFormModal
        visible={modalVisible}
        editingItem={editingItem}
        type={type}
        title={title}
        amount={amount}
        categoryId={categoryId}
        frequency={frequency}
        scheduleDate={scheduleDate}
        note={note}
        modalError={modalError}
        saving={saving}
        activeCategories={activeCategories}
        selectedCategory={selectedCategory ?? undefined}
        onClose={closeModal}
        onSelectType={handleSelectType}
        onChangeTitle={(val) => {
          setTitle(val);
          if (modalError) setModalError('');
        }}
        onChangeAmount={(val) => {
          setAmount(val);
          if (modalError) setModalError('');
        }}
        onSelectCategory={(id) => {
          setCategoryId(id);
          if (modalError) setModalError('');
        }}
        onSelectFrequency={setFrequency}
        onChangeDate={(val) => {
          setScheduleDate(val);
          if (modalError) setModalError('');
        }}
        onChangeNote={setNote}
        onNavigateCategories={handleNavigateCategories}
        onRequestDelete={() => setConfirmModalDelete(true)}
        onSave={handleSave}
      />

      <AppDialog
        visible={pendingCardDeleteId !== null}
        testID="recurring-card-delete-dialog"
        title="Hapus jadwal?"
        message="Jadwal transaksi berulang ini akan dihapus. Transaksi yang sudah tercatat tidak ikut terhapus."
        icon="trash-2"
        tone="danger"
        showCancel
        cancelLabel="Batal"
        confirmLabel="Ya, hapus"
        cancelTestID="recurring-cancel-delete-btn"
        confirmTestID="recurring-confirm-delete-btn"
        confirmLoading={processingId === pendingCardDeleteId}
        onCancel={() => setPendingCardDeleteId(null)}
        onConfirm={() => {
          if (pendingCardDeleteId !== null) {
            handleDeleteFromCard(pendingCardDeleteId);
          }
        }}
      />

      <AppDialog
        visible={confirmModalDelete}
        testID="recurring-modal-delete-dialog"
        title="Hapus jadwal?"
        message="Jadwal ini akan dihapus. Transaksi yang sudah tercatat sebelumnya tidak ikut terhapus."
        icon="trash-2"
        tone="danger"
        showCancel
        cancelLabel="Batal"
        confirmLabel="Ya, hapus"
        cancelTestID="cancel-delete-recurring-btn"
        confirmTestID="confirm-delete-recurring-btn"
        confirmLoading={saving}
        onCancel={() => setConfirmModalDelete(false)}
        onConfirm={handleDeleteFromModal}
      />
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
});
