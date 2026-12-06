import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../../context/ThemeContext';
import { DatePickerField } from '../DatePickerField';
import { DropdownField } from '../DropdownField';
import { NumericCurrencyInput } from '../NumericCurrencyInput';
import { metrics, radii, spacing } from '../../theme/spacing';
import { fontFamilies, typography } from '../../theme/typography';
import type {
  CategoryWithCount,
  RecurringFrequency,
  RecurringTransactionWithCategory,
  TransactionType,
} from '../../types/models';
import { FREQUENCY_LABEL_MAP } from './RecurringScheduleCard';

const FREQUENCY_OPTIONS: { key: RecurringFrequency; label: string }[] = [
  { key: 'daily', label: 'Harian' },
  { key: 'weekly', label: 'Mingguan' },
  { key: 'monthly', label: 'Bulanan' },
  { key: 'yearly', label: 'Tahunan' },
];

interface RecurringFormModalProps {
  visible: boolean;
  editingItem: RecurringTransactionWithCategory | null;
  type: TransactionType;
  title: string;
  amount: number;
  categoryId: number | null;
  frequency: RecurringFrequency;
  scheduleDate: string;
  note: string;
  modalError: string;
  saving: boolean;
  activeCategories: CategoryWithCount[];
  selectedCategory: CategoryWithCount | undefined;
  onClose: () => void;
  onSelectType: (nextType: TransactionType) => void;
  onChangeTitle: (val: string) => void;
  onChangeAmount: (val: number) => void;
  onSelectCategory: (id: number) => void;
  onSelectFrequency: (freq: RecurringFrequency) => void;
  onChangeDate: (val: string) => void;
  onChangeNote: (val: string) => void;
  onNavigateCategories: () => void;
  onRequestDelete: () => void;
  onSave: () => void;
}

export function RecurringFormModal({
  visible,
  editingItem,
  type,
  title,
  amount,
  categoryId,
  frequency,
  scheduleDate,
  note,
  modalError,
  saving,
  activeCategories,
  selectedCategory,
  onClose,
  onSelectType,
  onChangeTitle,
  onChangeAmount,
  onSelectCategory,
  onSelectFrequency,
  onChangeDate,
  onChangeNote,
  onNavigateCategories,
  onRequestDelete,
  onSave,
}: RecurringFormModalProps) {
  const { colors } = useAppTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalOverlay}
      >
        <Pressable style={styles.modalBackdrop} onPress={onClose} />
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
              onPress={onClose}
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
                onPress={() => onSelectType('expense')}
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
                        type === 'expense' ? colors.primaryText : colors.muted,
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
                onPress={() => onSelectType('income')}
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
                onChangeText={onChangeTitle}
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
              onChangeValue={onChangeAmount}
            />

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
                  onPress={onNavigateCategories}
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
            ) : null}

            <View style={styles.dropdownRow}>
              {activeCategories.length > 0 ? (
                <DropdownField
                  testID="recurring-category-dropdown"
                  label={`Kategori ${
                    type === 'expense' ? 'pengeluaran' : 'pemasukan'
                  }`}
                  valueLabel={selectedCategory?.name ?? ''}
                  placeholder="Pilih kategori"
                  selectedKey={categoryId ? String(categoryId) : undefined}
                  modalTitle="Pilih kategori"
                  options={activeCategories.map((cat) => ({
                    key: String(cat.id),
                    label: cat.name,
                    testID: `recurring-cat-${cat.id}`,
                  }))}
                  onSelect={(key) => onSelectCategory(Number(key))}
                  style={styles.dropdownCol}
                />
              ) : null}

              <DropdownField
                testID="recurring-frequency-dropdown"
                label="Frekuensi"
                valueLabel={FREQUENCY_LABEL_MAP[frequency]}
                selectedKey={frequency}
                modalTitle="Frekuensi pengulangan"
                options={FREQUENCY_OPTIONS.map((opt) => ({
                  key: opt.key,
                  label: opt.label,
                  testID: `recurring-freq-${opt.key}`,
                }))}
                onSelect={(key) => onSelectFrequency(key as RecurringFrequency)}
                style={styles.dropdownCol}
              />
            </View>

            <DatePickerField
              label={editingItem ? 'Jatuh tempo berikutnya' : 'Tanggal mulai'}
              value={scheduleDate}
              onChange={onChangeDate}
              testID="recurring-date-picker"
            />

            <View style={styles.fieldGroup}>
              <Text style={[typography.smallMedium, { color: colors.text }]}>
                Catatan (opsional)
              </Text>
              <TextInput
                testID="recurring-note-input"
                value={note}
                onChangeText={onChangeNote}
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

            <View style={styles.modalActionRow}>
              {editingItem ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Hapus jadwal berulang"
                  testID="delete-recurring-btn"
                  disabled={saving}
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
                testID="save-recurring-btn"
                disabled={saving}
                onPress={onSave}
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
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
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
  dropdownRow: {
    width: '100%',
    minWidth: 0,
    flexDirection: 'column',
    gap: spacing.space4,
  },
  dropdownCol: {
    width: '100%',
    minWidth: 0,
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
  primaryBtnText: {
    fontFamily: fontFamilies.semiBold,
  },
});
