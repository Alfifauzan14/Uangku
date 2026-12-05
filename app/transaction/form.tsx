import React, { useCallback, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../../src/context/ThemeContext';
import { getCategories } from '../../src/db/repositories/categoryRepo';
import { createTransaction } from '../../src/db/repositories/transactionRepo';
import { AppDialog } from '../../src/components/AppDialog';
import { DatePickerField } from '../../src/components/DatePickerField';
import { DropdownField } from '../../src/components/DropdownField';
import { NumericCurrencyInput } from '../../src/components/NumericCurrencyInput';
import { metrics, radii, spacing } from '../../src/theme/spacing';
import { typography } from '../../src/theme/typography';
import { getTodayDateString, isValidDateString } from '../../src/utils/date';
import type { CategoryWithCount, TransactionType } from '../../src/types/models';

export default function TransactionFormScreen() {
  const { colors, categoryHues } = useAppTheme();
  const router = useRouter();

  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState<number>(0);
  const [categories, setCategories] = useState<CategoryWithCount[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(
    null
  );
  const [transactionDate, setTransactionDate] = useState<string>(() =>
    getTodayDateString()
  );
  const [note, setNote] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const selectedCategory = categories.find((c) => c.id === selectedCategoryId);

  const loadCategoryOptions = useCallback(async (targetType: TransactionType) => {
    try {
      const list = await getCategories(targetType);
      setCategories(list);
      setSelectedCategoryId((prev) => {
        if (prev && list.some((c) => c.id === prev)) {
          return prev;
        }
        return list[0]?.id ?? null;
      });
    } catch {
      setCategories([]);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadCategoryOptions(type);
    }, [loadCategoryOptions, type])
  );

  const handleSelectType = (nextType: TransactionType) => {
    setType(nextType);
    setErrorMessage('');
  };

  const handleSubmit = async () => {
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
      await createTransaction({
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
        err instanceof Error ? err.message : 'Gagal menyimpan transaksi.'
      );
    } finally {
      setSubmitting(false);
    }
  };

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
            testID="type-tab-expense"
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
            testID="type-tab-income"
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

        <AppDialog
          visible={Boolean(errorMessage)}
          testID="transaction-form-error"
          title="Tidak bisa menyimpan"
          message={errorMessage}
          icon="alert-circle"
          tone="danger"
          confirmLabel="Mengerti"
          confirmTestID="transaction-form-error-confirm-btn"
          onConfirm={() => setErrorMessage('')}
        />

        <NumericCurrencyInput
          testID="transaction-amount-input"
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
            <View style={styles.labelRow}>
              <Text style={[typography.smallMedium, { color: colors.text }]}>
                Kategori
              </Text>
              <Pressable
                accessibilityRole="button"
                testID="open-manage-categories-btn"
                onPress={() => router.push('/categories')}
                style={styles.manageCategoriesBtn}
              >
                <Text style={[typography.meta, { color: colors.accent }]}>
                  Kelola kategori
                </Text>
              </Pressable>
            </View>

            {categories.length === 0 ? (
              <View
                testID="empty-categories-card"
                style={[
                  styles.emptyCategoriesCard,
                  {
                    backgroundColor: colors.raised,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.emptyCategoriesHeader}>
                  <Feather name="folder" size={18} color={colors.muted} />
                  <Text
                    style={[typography.bodyMedium, { color: colors.text }]}
                  >
                    Belum ada kategori
                  </Text>
                </View>
                <Text style={[typography.small, { color: colors.muted }]}>
                  {type === 'expense'
                    ? 'Buat kategori pengeluaran terlebih dahulu sebelum mencatat transaksi.'
                    : 'Buat kategori pemasukan terlebih dahulu sebelum mencatat transaksi.'}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  testID="go-create-category-btn"
                  onPress={() => router.push('/categories')}
                  style={({ pressed }) => [
                    styles.goCreateCategoryBtn,
                    {
                      backgroundColor: colors.primary,
                      opacity: pressed ? 0.88 : 1,
                    },
                  ]}
                >
                  <Feather
                    name="plus"
                    size={16}
                    color={colors.primaryText}
                  />
                  <Text
                    style={[
                      typography.smallMedium,
                      { color: colors.primaryText },
                    ]}
                  >
                    Buat kategori dulu
                  </Text>
                </Pressable>
              </View>
            ) : (
              <DropdownField
                testID="open-category-modal-btn"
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
                    testID: `category-chip-${cat.id}`,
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
            )}
          </View>

          <DatePickerField
            value={transactionDate}
            onChange={(nextDate) => {
              setTransactionDate(nextDate);
              if (errorMessage) setErrorMessage('');
            }}
            label="Tanggal transaksi"
            testID="transaction-date-picker"
          />

          <View style={styles.fieldGroup}>
            <Text style={[typography.smallMedium, { color: colors.text }]}>
              Catatan
            </Text>
            <TextInput
              testID="transaction-note-input"
              value={note}
              onChangeText={setNote}
              placeholder="Tulis catatan (opsional)"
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

          <View style={styles.actionRow}>
            <Pressable
              accessibilityRole="button"
              testID="cancel-transaction-btn"
              onPress={() =>
                router.canGoBack() ? router.back() : router.replace('/(tabs)')
              }
              style={[
                styles.secondaryButton,
                {
                  backgroundColor: colors.raised,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[typography.bodyMedium, { color: colors.text }]}>
                Batal
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              testID="save-transaction-btn"
              disabled={submitting}
              onPress={handleSubmit}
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
                Simpan
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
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
  fieldGroup: {
    gap: spacing.space2,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  emptyCategoriesCard: {
    borderWidth: 1,
    borderRadius: radii.cardSubtle,
    padding: spacing.space4,
    gap: spacing.space2,
  },
  emptyCategoriesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.space2,
  },
  goCreateCategoryBtn: {
    marginTop: spacing.space1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.space2,
    minHeight: metrics.minTouchTarget,
    borderRadius: radii.button,
    paddingHorizontal: spacing.space4,
  },
  manageCategoriesBtn: {
    minHeight: 44,
    justifyContent: 'center',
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
  actionRow: {
    flexDirection: 'row',
    gap: spacing.space3,
    marginTop: spacing.space2,
  },
  secondaryButton: {
    flex: 1,
    minHeight: metrics.primaryButtonHeight,
    borderRadius: radii.button,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButton: {
    flex: 2,
    minHeight: metrics.primaryButtonHeight,
    borderRadius: radii.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
