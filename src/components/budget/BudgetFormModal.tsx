import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../../context/ThemeContext';
import { DropdownField } from '../DropdownField';
import { NumericCurrencyInput } from '../NumericCurrencyInput';
import { metrics, radii, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import type { BudgetStatusItem, CategoryWithCount } from '../../types/models';

interface BudgetFormModalProps {
  visible: boolean;
  editingBudget: BudgetStatusItem | null;
  expenseCategories: CategoryWithCount[];
  budgetItems: BudgetStatusItem[];
  selectedCategoryId: number | null;
  limitAmount: number;
  errorMessage: string;
  submitting: boolean;
  onClose: () => void;
  onGoToCategories: () => void;
  onSelectCategory: (categoryId: number) => void;
  onChangeLimitAmount: (amount: number) => void;
  onRequestDelete: () => void;
  onSave: () => void;
}

export function BudgetFormModal({
  visible,
  editingBudget,
  expenseCategories,
  budgetItems,
  selectedCategoryId,
  limitAmount,
  errorMessage,
  submitting,
  onClose,
  onGoToCategories,
  onSelectCategory,
  onChangeLimitAmount,
  onRequestDelete,
  onSave,
}: BudgetFormModalProps) {
  const { colors, categoryHues } = useAppTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <Pressable style={styles.modalBackdrop} onPress={onClose} />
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
              onPress={onClose}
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

          <ScrollView
            style={styles.modalScroll}
            contentContainerStyle={styles.modalScrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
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
                    Belum ada kategori pengeluaran. Buat kategori terlebih
                    dahulu untuk mengatur anggaran.
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    testID="budget-go-categories-btn"
                    onPress={onGoToCategories}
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
                <DropdownField
                  testID="budget-category-dropdown"
                  valueLabel={
                    expenseCategories.find((c) => c.id === selectedCategoryId)
                      ?.name ?? ''
                  }
                  placeholder="Pilih kategori pengeluaran"
                  selectedKey={
                    selectedCategoryId !== null
                      ? String(selectedCategoryId)
                      : undefined
                  }
                  modalTitle="Pilih kategori pengeluaran"
                  options={expenseCategories.map((c) => {
                    const hue =
                      categoryHues[c.color_key] ?? categoryHues.cobalt;
                    const isAlreadyAssigned =
                      !editingBudget &&
                      budgetItems.some((b) => b.category_id === c.id);
                    return {
                      key: String(c.id),
                      label: `${c.name}${isAlreadyAssigned ? ' (Sudah ada)' : ''}`,
                      testID: `budget-select-cat-${c.id}`,
                      leading: (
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
                      ),
                    };
                  })}
                  onSelect={(key) => onSelectCategory(Number(key))}
                />
              )}
            </View>

            <NumericCurrencyInput
              testID="budget-limit-input"
              label="Batas nominal bulanan"
              value={limitAmount}
              onChangeValue={onChangeLimitAmount}
            />

            <View style={styles.modalActionRow}>
              {editingBudget ? (
                <Pressable
                  accessibilityRole="button"
                  testID="delete-budget-btn"
                  disabled={submitting}
                  onPress={onRequestDelete}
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
                onPress={onSave}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  {
                    backgroundColor: colors.primary,
                    opacity: pressed || submitting ? 0.88 : 1,
                  },
                ]}
              >
                <Text
                  style={[typography.bodyMedium, { color: colors.primaryText }]}
                >
                  {editingBudget ? 'Simpan perubahan' : 'Tetapkan anggaran'}
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
    maxHeight: '88%',
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.space5,
    gap: spacing.space4,
    elevation: 6,
  },
  modalScroll: {
    flexGrow: 0,
  },
  modalScrollContent: {
    gap: spacing.space4,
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
});
