import React, { useCallback, useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../../src/context/ThemeContext';
import { getCategories } from '../../src/db/repositories/categoryRepo';
import {
  deleteTransaction,
  getTransactionById,
  updateTransaction,
} from '../../src/db/repositories/transactionRepo';
import { DatePickerField } from '../../src/components/DatePickerField';
import { NumericCurrencyInput } from '../../src/components/NumericCurrencyInput';
import { metrics, radii, spacing } from '../../src/theme/spacing';
import { typography } from '../../src/theme/typography';
import { isValidDateString } from '../../src/utils/date';
import type { CategoryWithCount, TransactionType } from '../../src/types/models';

export default function TransactionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const transactionId = Number(id);
  const { colors, categoryHues } = useAppTheme();
  const router = useRouter();

  const [loading, setLoading] = useState<boolean>(true);
  const [notFound, setNotFound] = useState<boolean>(false);
  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState<number>(0);
  const [categories, setCategories] = useState<CategoryWithCount[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(
    null
  );
  const [transactionDate, setTransactionDate] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [confirmingDelete, setConfirmingDelete] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [categoryModalVisible, setCategoryModalVisible] = useState<boolean>(false);

  const selectedCategory = categories.find((c) => c.id === selectedCategoryId);

  const loadCategoriesForType = useCallback(
    async (targetType: TransactionType, preferredCategoryId?: number) => {
      const list = await getCategories(targetType);
      setCategories(list);
      if (
        preferredCategoryId &&
        list.some((c) => c.id === preferredCategoryId)
      ) {
        setSelectedCategoryId(preferredCategoryId);
      } else {
        setSelectedCategoryId(list[0]?.id ?? null);
      }
    },
    []
  );

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        if (!transactionId || Number.isNaN(transactionId)) {
          setNotFound(true);
          setLoading(false);
          return;
        }
        const tx = await getTransactionById(transactionId);
        if (!mounted) return;
        if (!tx) {
          setNotFound(true);
          setLoading(false);
          return;
        }
        setType(tx.type);
        setAmount(tx.amount);
        setTransactionDate(tx.transaction_date);
        setNote(tx.note);
        await loadCategoriesForType(tx.type, tx.category_id);
        setLoading(false);
      } catch {
        if (mounted) {
          setNotFound(true);
          setLoading(false);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [transactionId, loadCategoriesForType]);

  const handleSelectType = async (nextType: TransactionType) => {
    setType(nextType);
    setErrorMessage('');
    try {
      await loadCategoriesForType(nextType);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal memuat kategori.'
      );
    }
  };

  const handleUpdate = async () => {
    setErrorMessage('');

    if (amount <= 0) {
      setErrorMessage('Masukkan nominal lebih dari Rp0.');
      return;
    }

    if (!selectedCategoryId) {
      setErrorMessage('Pilih kategori transaksi terlebih dahulu.');
      return;
    }

    if (!isValidDateString(transactionDate.trim())) {
      setErrorMessage('Format tanggal transaksi tidak valid (YYYY-MM-DD).');
      return;
    }

    setSubmitting(true);
    try {
      await updateTransaction(transactionId, {
        type,
        amount,
        category_id: selectedCategoryId,
        transaction_date: transactionDate.trim(),
        note: note.trim(),
      });
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/(tabs)');
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal memperbarui transaksi.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    setSubmitting(true);
    try {
      await deleteTransaction(transactionId);
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/(tabs)');
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal menghapus transaksi.'
      );
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.centerBox, { backgroundColor: colors.ground }]}>
        <Text style={[typography.body, { color: colors.muted }]}>
          Memuat transaksi...
        </Text>
      </View>
    );
  }

  if (notFound) {
    return (
      <View style={[styles.centerBox, { backgroundColor: colors.ground }]}>
        <Text style={[typography.bodyMedium, { color: colors.text }]}>
          Transaksi tidak ditemukan.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: colors.ground }]}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.contentColumn}>
        <View
          style={[
            styles.typeSegment,
            { backgroundColor: colors.raised, borderColor: colors.border },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            testID="edit-type-tab-expense"
            onPress={() => handleSelectType('expense')}
            style={[
              styles.segmentBtn,
              type === 'expense' && {
                backgroundColor: colors.primary,
              },
            ]}
          >
            <Text
              style={[
                typography.smallMedium,
                {
                  color:
                    type === 'expense' ? colors.primaryText : colors.muted,
                },
              ]}
            >
              Pengeluaran
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            testID="edit-type-tab-income"
            onPress={() => handleSelectType('income')}
            style={[
              styles.segmentBtn,
              type === 'income' && {
                backgroundColor: colors.primary,
              },
            ]}
          >
            <Text
              style={[
                typography.smallMedium,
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

        {errorMessage ? (
          <View
            testID="edit-transaction-error"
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

        <NumericCurrencyInput
          testID="edit-transaction-amount-input"
          label="Nominal"
          value={amount}
          quickAmounts={[10000, 25000, 50000, 100000]}
          onChangeValue={(val) => {
            setAmount(val);
            if (errorMessage) setErrorMessage('');
          }}
        />

        <View
          style={[
            styles.formCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.fieldGroup}>
            <Text style={[typography.smallMedium, { color: colors.text }]}>
              Kategori
            </Text>

            <Pressable
              accessibilityRole="button"
              testID="edit-open-category-modal-btn"
              onPress={() => setCategoryModalVisible(true)}
              style={({ pressed }) => [
                styles.categorySelectorCard,
                {
                  backgroundColor: colors.raised,
                  borderColor: colors.border,
                  opacity: pressed ? 0.88 : 1,
                },
              ]}
            >
              {selectedCategory ? (
                <View style={styles.selectedCatRow}>
                  <View
                    style={[
                      styles.selectedCatIconBox,
                      {
                        backgroundColor:
                          categoryHues[selectedCategory.color_key]?.bg ??
                          categoryHues.cobalt.bg,
                      },
                    ]}
                  >
                    <Feather
                      name={
                        (selectedCategory.icon_name as keyof typeof Feather.glyphMap) ||
                        'tag'
                      }
                      size={22}
                      color={
                        categoryHues[selectedCategory.color_key]?.ink ??
                        categoryHues.cobalt.ink
                      }
                    />
                  </View>
                  <View style={styles.selectedCatInfo}>
                    <Text
                      numberOfLines={1}
                      style={[typography.bodyMedium, { color: colors.text }]}
                    >
                      {selectedCategory.name}
                    </Text>
                    <Text style={[typography.meta, { color: colors.muted }]}>
                      Ketuk untuk ganti kategori
                    </Text>
                  </View>
                  <Feather name="chevron-right" size={20} color={colors.muted} />
                </View>
              ) : (
                <View style={styles.selectedCatRow}>
                  <View
                    style={[
                      styles.selectedCatIconBox,
                      { backgroundColor: colors.surface },
                    ]}
                  >
                    <Feather name="tag" size={22} color={colors.muted} />
                  </View>
                  <Text
                    style={[
                      typography.body,
                      { color: colors.faint, flex: 1 },
                    ]}
                  >
                    Pilih kategori transaksi...
                  </Text>
                  <Feather name="chevron-right" size={20} color={colors.muted} />
                </View>
              )}
            </Pressable>
          </View>

          <DatePickerField
            value={transactionDate}
            onChange={(nextDate) => {
              setTransactionDate(nextDate);
              if (errorMessage) setErrorMessage('');
            }}
            label="Tanggal transaksi"
            showQuickChips
            testID="edit-transaction-date-picker"
          />

          <View style={styles.fieldGroup}>
            <Text style={[typography.smallMedium, { color: colors.text }]}>
              Catatan
            </Text>
            <TextInput
              testID="edit-transaction-note-input"
              value={note}
              onChangeText={setNote}
              placeholder="Catatan transaksi (opsional)"
              placeholderTextColor={colors.faint}
              maxLength={200}
              style={[
                typography.body,
                styles.textInput,
                {
                  backgroundColor: colors.raised,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />
          </View>

          <Pressable
            accessibilityRole="button"
            testID="update-transaction-btn"
            disabled={submitting}
            onPress={handleUpdate}
            style={({ pressed }) => [
              styles.primaryButton,
              {
                backgroundColor: colors.primary,
                opacity: pressed || submitting ? 0.85 : 1,
              },
            ]}
          >
            <Text
              style={[typography.bodyMedium, { color: colors.primaryText }]}
            >
              Simpan perubahan
            </Text>
          </Pressable>
        </View>

        {!confirmingDelete ? (
          <Pressable
            accessibilityRole="button"
            testID="delete-transaction-btn"
            disabled={submitting}
            onPress={() => setConfirmingDelete(true)}
            style={({ pressed }) => [
              styles.destructiveButton,
              {
                backgroundColor: colors.dangerPillBg,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Feather name="trash-2" size={18} color={colors.dangerPillInk} />
            <Text
              style={[typography.bodyMedium, { color: colors.dangerPillInk }]}
            >
              Hapus transaksi
            </Text>
          </Pressable>
        ) : (
          <View
            testID="delete-confirm-box"
            style={[
              styles.confirmCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.dangerText,
              },
            ]}
          >
            <Text style={[typography.bodyMedium, { color: colors.text }]}>
              Yakin ingin menghapus transaksi ini?
            </Text>
            <Text style={[typography.small, { color: colors.muted }]}>
              Tindakan ini akan memperbarui total saldo dan laporan bulanan Anda.
            </Text>
            <View style={styles.confirmActionRow}>
              <Pressable
                accessibilityRole="button"
                testID="cancel-delete-transaction-btn"
                onPress={() => setConfirmingDelete(false)}
                style={[
                  styles.secondaryButton,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.control,
                  },
                ]}
              >
                <Text style={[typography.smallMedium, { color: colors.text }]}>
                  Batal
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                testID="confirm-delete-transaction-btn"
                disabled={submitting}
                onPress={handleConfirmDelete}
                style={[
                  styles.confirmDeleteButton,
                  { backgroundColor: '#B91C1C' },
                ]}
              >
                <Text style={[typography.smallMedium, { color: '#FFFFFF' }]}>
                  Ya, hapus
                </Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>

      <Modal
        visible={categoryModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setCategoryModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setCategoryModalVisible(false)}
          />
          <View
            style={[
              styles.modalSheet,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderTitleGroup}>
                <Text style={[typography.section, { color: colors.text }]}>
                  Pilih Kategori
                </Text>
                <Text style={[typography.small, { color: colors.muted }]}>
                  {type === 'expense'
                    ? 'Kategori Pengeluaran'
                    : 'Kategori Pemasukan'}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                testID="edit-close-category-modal-btn"
                onPress={() => setCategoryModalVisible(false)}
                style={styles.modalCloseBtn}
              >
                <Feather name="x" size={20} color={colors.text} />
              </Pressable>
            </View>

            <ScrollView
              style={styles.categoryModalList}
              contentContainerStyle={styles.categoryModalListContent}
              showsVerticalScrollIndicator={false}
            >
              {categories.map((cat) => {
                const isSelected = cat.id === selectedCategoryId;
                const hue =
                  categoryHues[cat.color_key] ?? categoryHues.cobalt;
                return (
                  <Pressable
                    key={cat.id}
                    accessibilityRole="button"
                    testID={`edit-category-chip-${cat.id}`}
                    onPress={() => {
                      setSelectedCategoryId(cat.id);
                      setCategoryModalVisible(false);
                    }}
                    style={({ pressed }) => [
                      styles.categoryModalRow,
                      {
                        backgroundColor: isSelected
                          ? colors.accentSoft
                          : colors.surface,
                        borderColor: isSelected
                          ? colors.accent
                          : colors.border,
                        opacity: pressed ? 0.88 : 1,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.modalCatIconBox,
                        { backgroundColor: hue.bg },
                      ]}
                    >
                      <Feather
                        name={
                          (cat.icon_name as keyof typeof Feather.glyphMap) ||
                          'tag'
                        }
                        size={20}
                        color={hue.ink}
                      />
                    </View>

                    <Text
                      numberOfLines={1}
                      style={[
                        typography.bodyMedium,
                        styles.modalCatName,
                        {
                          color: isSelected
                            ? colors.accentInk
                            : colors.text,
                        },
                      ]}
                    >
                      {cat.name}
                    </Text>

                    {isSelected ? (
                      <View
                        style={[
                          styles.radioCheckCircle,
                          {
                            backgroundColor: colors.primary,
                            borderColor: colors.primary,
                          },
                        ]}
                      >
                        <Feather
                          name="check"
                          size={14}
                          color={colors.primaryText}
                        />
                      </View>
                    ) : (
                      <View
                        style={[
                          styles.radioCheckCircle,
                          {
                            backgroundColor: 'transparent',
                            borderColor: colors.control,
                          },
                        ]}
                      />
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.space5,
  },
  scrollContent: {
    padding: spacing.space4,
    paddingBottom: spacing.space8,
    alignItems: 'center',
  },
  contentColumn: {
    width: '100%',
    maxWidth: 600,
    gap: spacing.space5,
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
  formCard: {
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.space5,
    gap: spacing.space4,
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
  fieldGroup: {
    gap: spacing.space2,
  },
  categorySelectorCard: {
    borderWidth: 1,
    borderRadius: radii.cardSubtle,
    padding: spacing.space3,
    minHeight: 64,
    justifyContent: 'center',
  },
  selectedCatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.space3,
  },
  selectedCatIconBox: {
    width: 44,
    height: 44,
    borderRadius: radii.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedCatInfo: {
    flex: 1,
    gap: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
  },
  modalSheet: {
    width: '100%',
    maxHeight: '80%',
    borderTopLeftRadius: radii.card,
    borderTopRightRadius: radii.card,
    borderTopWidth: 1,
    paddingTop: spacing.space4,
    paddingBottom: spacing.space8,
    gap: spacing.space3,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.space4,
    paddingBottom: spacing.space2,
  },
  modalHeaderTitleGroup: {
    gap: 2,
  },
  modalCloseBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryModalList: {
    maxHeight: 400,
  },
  categoryModalListContent: {
    paddingHorizontal: spacing.space4,
    gap: spacing.space2,
  },
  categoryModalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.space3,
    borderRadius: radii.control,
    borderWidth: 1,
    gap: spacing.space3,
    minHeight: 56,
  },
  modalCatIconBox: {
    width: 40,
    height: 40,
    borderRadius: radii.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCatName: {
    flex: 1,
  },
  radioCheckCircle: {
    width: 22,
    height: 22,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textInput: {
    borderWidth: 1,
    borderRadius: radii.control,
    paddingHorizontal: spacing.space4,
    paddingVertical: spacing.space3,
    minHeight: metrics.secondaryButtonHeight,
  },
  primaryButton: {
    minHeight: metrics.primaryButtonHeight,
    borderRadius: radii.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  destructiveButton: {
    flexDirection: 'row',
    gap: spacing.space2,
    minHeight: metrics.secondaryButtonHeight,
    borderRadius: radii.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmCard: {
    borderWidth: 1,
    borderRadius: radii.cardSubtle,
    padding: spacing.space4,
    gap: spacing.space2,
  },
  confirmActionRow: {
    flexDirection: 'row',
    gap: spacing.space3,
    marginTop: spacing.space2,
  },
  secondaryButton: {
    flex: 1,
    minHeight: metrics.secondaryButtonHeight,
    borderRadius: radii.button,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmDeleteButton: {
    flex: 1,
    minHeight: metrics.secondaryButtonHeight,
    borderRadius: radii.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
