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
import { CATEGORY_COLOR_KEYS } from '../../theme/colors';
import { metrics, radii, spacing } from '../../theme/spacing';
import { fontFamilies, typography } from '../../theme/typography';
import { formatRupiah } from '../../utils/currency';
import { formatShortDateId } from '../../utils/date';
import type {
  CategoryColorKey,
  SavingsEntry,
  SavingsGoal,
} from '../../types/models';

const SAVINGS_ICONS: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
}[] = [
  { icon: 'target', label: 'Target' },
  { icon: 'shield', label: 'Proteksi' },
  { icon: 'home', label: 'Rumah' },
  { icon: 'briefcase', label: 'Kerja' },
  { icon: 'gift', label: 'Hadiah' },
  { icon: 'heart', label: 'Kesehatan' },
  { icon: 'trending-up', label: 'Investasi' },
  { icon: 'book-open', label: 'Pendidikan' },
];

interface SavingsGoalFormModalProps {
  visible: boolean;
  editingGoal: SavingsGoal | null;
  goalName: string;
  targetAmount: number;
  initialAmount: number;
  defaultAffectBalance: boolean;
  deadline: string;
  colorKey: CategoryColorKey;
  iconName: string;
  goalModalError: string;
  savingGoal: boolean;
  entriesLoading: boolean;
  goalEntries: SavingsEntry[];
  onClose: () => void;
  onChangeGoalName: (val: string) => void;
  onChangeTargetAmount: (val: number) => void;
  onChangeInitialAmount: (val: number) => void;
  onChangeDefaultAffectBalance: (val: boolean) => void;
  onChangeDeadline: (val: string) => void;
  onChangeColorKey: (key: CategoryColorKey) => void;
  onChangeIconName: (icon: string) => void;
  onRequestDelete: () => void;
  onSave: () => void;
}

export function SavingsGoalFormModal({
  visible,
  editingGoal,
  goalName,
  targetAmount,
  initialAmount,
  defaultAffectBalance,
  deadline,
  colorKey,
  iconName,
  goalModalError,
  savingGoal,
  entriesLoading,
  goalEntries,
  onClose,
  onChangeGoalName,
  onChangeTargetAmount,
  onChangeInitialAmount,
  onChangeDefaultAffectBalance,
  onChangeDeadline,
  onChangeColorKey,
  onChangeIconName,
  onRequestDelete,
  onSave,
}: SavingsGoalFormModalProps) {
  const { colors, categoryHues } = useAppTheme();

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
          testID="savings-goal-modal"
          style={[
            styles.modalCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.modalHeader}>
            <Text style={[typography.section, { color: colors.text }]}>
              {editingGoal ? 'Ubah target tabungan' : 'Target tabungan baru'}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tutup modal target tabungan"
              testID="close-savings-goal-modal-btn"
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
            {goalModalError ? (
              <View
                testID="savings-goal-modal-error"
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
                  {goalModalError}
                </Text>
              </View>
            ) : null}

            <View style={styles.fieldGroup}>
              <Text style={[typography.smallMedium, { color: colors.text }]}>
                Nama target
              </Text>
              <TextInput
                testID="savings-name-input"
                value={goalName}
                onChangeText={onChangeGoalName}
                placeholder="Contoh: Dana Darurat"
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
              testID="savings-target-input"
              label="Target nominal"
              value={targetAmount}
              onChangeValue={onChangeTargetAmount}
            />

            {!editingGoal ? (
              <NumericCurrencyInput
                testID="savings-initial-input"
                label="Saldo awal (opsional)"
                value={initialAmount}
                onChangeValue={onChangeInitialAmount}
              />
            ) : null}

            <View style={styles.fieldGroup}>
              <Text style={[typography.smallMedium, { color: colors.text }]}>
                Mode saldo bawaan
              </Text>
              <View
                style={[
                  styles.modeSegment,
                  { backgroundColor: colors.raised, borderColor: colors.border },
                ]}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: defaultAffectBalance }}
                  testID="savings-mode-affect"
                  onPress={() => onChangeDefaultAffectBalance(true)}
                  style={[
                    styles.modeBtn,
                    defaultAffectBalance && {
                      backgroundColor: colors.primary,
                    },
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      typography.meta,
                      styles.modeBtnText,
                      {
                        color: defaultAffectBalance
                          ? colors.primaryText
                          : colors.muted,
                      },
                    ]}
                  >
                    Potong Saldo Utama
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: !defaultAffectBalance }}
                  testID="savings-mode-separate"
                  onPress={() => onChangeDefaultAffectBalance(false)}
                  style={[
                    styles.modeBtn,
                    !defaultAffectBalance && {
                      backgroundColor: colors.primary,
                    },
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      typography.meta,
                      styles.modeBtnText,
                      {
                        color: !defaultAffectBalance
                          ? colors.primaryText
                          : colors.muted,
                      },
                    ]}
                  >
                    Pelacak Terpisah
                  </Text>
                </Pressable>
              </View>
              <Text style={[typography.meta, { color: colors.muted }]}>
                {defaultAffectBalance
                  ? 'Setor akan mengurangi Saldo Utama dan Tarik mengembalikannya ke Saldo Utama.'
                  : 'Progres target dicatat terpisah tanpa mengubah Saldo Utama bulanan.'}
              </Text>
            </View>

            <DatePickerField
              label="Target tanggal (opsional)"
              placeholder="Pilih tanggal target"
              allowClear
              value={deadline}
              onChange={onChangeDeadline}
              testID="savings-deadline-picker"
            />

            <View style={styles.fieldGroup}>
              <Text style={[typography.smallMedium, { color: colors.text }]}>
                Warna target
              </Text>
              <DropdownField
                testID="savings-color-dropdown"
                valueLabel={
                  (categoryHues[colorKey] ?? categoryHues.cobalt).label
                }
                selectedKey={colorKey}
                modalTitle="Pilih warna target"
                columns={4}
                options={CATEGORY_COLOR_KEYS.map((key) => ({
                  key,
                  label: categoryHues[key].label,
                  testID: `savings-color-${key}`,
                  leading: (
                    <View
                      style={[
                        styles.colorSwatchInner,
                        { backgroundColor: categoryHues[key].ink },
                      ]}
                    />
                  ),
                }))}
                onSelect={(key) => onChangeColorKey(key as CategoryColorKey)}
                triggerLeading={
                  <View
                    style={[
                      styles.triggerSwatch,
                      {
                        backgroundColor:
                          (categoryHues[colorKey] ?? categoryHues.cobalt).bg,
                        borderColor:
                          (categoryHues[colorKey] ?? categoryHues.cobalt).ink,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.colorSwatchInner,
                        {
                          backgroundColor:
                            (categoryHues[colorKey] ?? categoryHues.cobalt).ink,
                        },
                      ]}
                    />
                  </View>
                }
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[typography.smallMedium, { color: colors.text }]}>
                Ikon target
              </Text>
              <DropdownField
                testID="savings-icon-dropdown"
                valueLabel={
                  SAVINGS_ICONS.find((option) => option.icon === iconName)
                    ?.label ?? iconName
                }
                selectedKey={iconName}
                modalTitle="Pilih ikon target"
                columns={4}
                options={SAVINGS_ICONS.map((option) => ({
                  key: option.icon,
                  label: option.label,
                  icon: option.icon,
                  testID: `savings-icon-${option.icon}`,
                }))}
                onSelect={onChangeIconName}
                triggerLeading={
                  <Feather
                    name={iconName as keyof typeof Feather.glyphMap}
                    size={18}
                    color={colors.text}
                  />
                }
              />
            </View>

            <View style={styles.modalActionRow}>
              {editingGoal ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Hapus target tabungan"
                  testID="delete-savings-goal-btn"
                  disabled={savingGoal}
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
                testID="save-savings-goal-btn"
                disabled={savingGoal}
                onPress={onSave}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  {
                    backgroundColor: colors.primary,
                    opacity: pressed || savingGoal ? 0.88 : 1,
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
                  {savingGoal
                    ? 'Menyimpan...'
                    : editingGoal
                      ? 'Simpan perubahan'
                      : 'Simpan target'}
                </Text>
              </Pressable>
            </View>

            {editingGoal ? (
              <View
                style={[
                  styles.entriesSection,
                  { borderTopColor: colors.rule },
                ]}
              >
                <Text style={[typography.smallMedium, { color: colors.text }]}>
                  Riwayat setor & tarik terbaru
                </Text>

                {entriesLoading ? (
                  <Text style={[typography.meta, { color: colors.muted }]}>
                    Memuat riwayat tabungan...
                  </Text>
                ) : goalEntries.length === 0 ? (
                  <Text style={[typography.meta, { color: colors.muted }]}>
                    Belum ada riwayat setor atau tarik untuk target ini.
                  </Text>
                ) : (
                  <View style={styles.entriesList}>
                    {goalEntries.slice(0, 10).map((entry) => {
                      const isDeposit = entry.action === 'deposit';
                      return (
                        <View
                          key={entry.id}
                          testID={`savings-entry-row-${entry.id}`}
                          style={[
                            styles.entryRow,
                            {
                              backgroundColor: colors.ground,
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          <View style={styles.entryLeft}>
                            <Text
                              style={[
                                typography.smallMedium,
                                { color: colors.text },
                              ]}
                            >
                              {isDeposit ? 'Setor' : 'Tarik'} ·{' '}
                              {formatShortDateId(entry.entry_date)}
                            </Text>
                            <Text
                              numberOfLines={1}
                              style={[typography.meta, { color: colors.muted }]}
                            >
                              {entry.affect_main_balance === 1
                                ? 'Potong saldo utama'
                                : 'Terpisah'}
                              {entry.note ? ` · ${entry.note}` : ''}
                            </Text>
                          </View>
                          <Text
                            style={[
                              typography.amountRow,
                              {
                                color: isDeposit
                                  ? colors.positiveText
                                  : colors.dangerText,
                              },
                            ]}
                          >
                            {isDeposit ? '+' : '-'}
                            {formatRupiah(entry.amount)}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                )}
              </View>
            ) : null}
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
  modeSegment: {
    flexDirection: 'row',
    borderRadius: radii.pill,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  modeBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.space2,
  },
  modeBtnText: {
    fontFamily: fontFamilies.semiBold,
  },
  triggerSwatch: {
    width: 28,
    height: 28,
    borderRadius: radii.badge,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  colorSwatchInner: {
    width: 20,
    height: 20,
    borderRadius: radii.badge,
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
  entriesSection: {
    borderTopWidth: 1,
    paddingTop: spacing.space3,
    gap: spacing.space2,
  },
  entriesList: {
    gap: spacing.space2,
  },
  entryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.space3,
    borderWidth: 1,
    borderRadius: radii.control,
    paddingHorizontal: spacing.space3,
    paddingVertical: spacing.space2,
  },
  entryLeft: {
    flex: 1,
    gap: 2,
  },
});
