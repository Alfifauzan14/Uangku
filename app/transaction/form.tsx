import React, { useCallback, useState } from 'react';
import {
  Modal,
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
import { DatePickerField } from '../../src/components/DatePickerField';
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
  const [categoryModalVisible, setCategoryModalVisible] = useState<boolean>(false);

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

        {errorMessage ? (
          <View
            testID="transaction-form-error"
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
          testID="transaction-amount-input"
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
              <Pressable
                accessibilityRole="button"
                testID="open-category-modal-btn"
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
                    <Feather
                      name="chevron-right"
                      size={20}
                      color={colors.muted}
                    />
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
                    <Feather
                      name="chevron-right"
                      size={20}
                      color={colors.muted}
                    />
                  </View>
                )}
              </Pressable>
            )}
          </View>

          <DatePickerField
            value={transactionDate}
            onChange={(nextDate) => {
              setTransactionDate(nextDate);
              if (errorMessage) setErrorMessage('');
            }}
            label="Tanggal transaksi"
            showQuickChips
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
                testID="close-category-modal-btn"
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
                    testID={`category-chip-${cat.id}`}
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

            <View style={styles.modalFooter}>
              <Pressable
                accessibilityRole="button"
                testID="modal-create-category-btn"
                onPress={() => {
                  setCategoryModalVisible(false);
                  router.push('/categories');
                }}
                style={({ pressed }) => [
                  styles.modalCreateCatBtn,
                  {
                    backgroundColor: colors.raised,
                    borderColor: colors.border,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text style={[typography.smallMedium, { color: colors.accent }]}>
                  + Buat kategori baru
                </Text>
              </Pressable>
            </View>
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
  modalFooter: {
    paddingHorizontal: spacing.space4,
    paddingTop: spacing.space1,
  },
  modalCreateCatBtn: {
    minHeight: metrics.minTouchTarget,
    borderRadius: radii.button,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.space4,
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
  manageCategoriesBtn: {
    minHeight: 44,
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
