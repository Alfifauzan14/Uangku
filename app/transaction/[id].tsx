import React, { useCallback, useEffect, useState } from 'react';
import {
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
import { AppDialog } from '../../src/components/AppDialog';
import { DatePickerField } from '../../src/components/DatePickerField';
import { DropdownField } from '../../src/components/DropdownField';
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

            <DropdownField
              testID="edit-open-category-modal-btn"
              valueLabel={selectedCategory?.name ?? ''}
              placeholder="Pilih kategori transaksi..."
              selectedKey={
                selectedCategoryId !== null
                  ? String(selectedCategoryId)
                  : undefined
              }
              modalTitle="Pilih kategori"
              options={categories.map((cat) => {
                const hue = categoryHues[cat.color_key] ?? categoryHues.cobalt;
                return {
                  key: String(cat.id),
                  label: cat.name,
                  testID: `edit-category-chip-${cat.id}`,
                  leading: (
                    <View
                      style={[styles.modalCatIconBox, { backgroundColor: hue.bg }]}
                    >
                      <Feather
                        name={
                          (cat.icon_name as keyof typeof Feather.glyphMap) ||
                          'tag'
                        }
                        size={18}
                        color={hue.ink}
                      />
                    </View>
                  ),
                };
              })}
              onSelect={(key) => {
                setSelectedCategoryId(Number(key));
                if (errorMessage) setErrorMessage('');
              }}
            />
          </View>

          <DatePickerField
            value={transactionDate}
            onChange={(nextDate) => {
              setTransactionDate(nextDate);
              if (errorMessage) setErrorMessage('');
            }}
            label="Tanggal transaksi"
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

        <AppDialog
          visible={confirmingDelete}
          testID="delete-confirm-box"
          title="Hapus transaksi?"
          message="Tindakan ini akan memperbarui total saldo dan laporan bulanan Anda."
          icon="trash-2"
          tone="danger"
          showCancel
          cancelLabel="Batal"
          confirmLabel="Ya, hapus"
          cancelTestID="cancel-delete-transaction-btn"
          confirmTestID="confirm-delete-transaction-btn"
          confirmLoading={submitting}
          onCancel={() => setConfirmingDelete(false)}
          onConfirm={handleConfirmDelete}
        />
      </View>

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
  modalCatIconBox: {
    width: 40,
    height: 40,
    borderRadius: radii.control,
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
});
