import React from 'react';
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
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../../context/ThemeContext';
import { DatePickerField } from '../DatePickerField';
import { NumericCurrencyInput } from '../NumericCurrencyInput';
import { metrics, radii, spacing } from '../../theme/spacing';
import { fontFamilies, typography } from '../../theme/typography';
import { formatRupiah } from '../../utils/currency';
import type { SavingsAction, SavingsGoal } from '../../types/models';

interface SavingsEntryFormModalProps {
  visible: boolean;
  entryGoal: SavingsGoal | null;
  entryAction: SavingsAction;
  entryAmount: number;
  entryAffectBalance: boolean;
  entryDate: string;
  entryNote: string;
  entryModalError: string;
  submittingEntry: boolean;
  onClose: () => void;
  onChangeAmount: (val: number) => void;
  onChangeAffectBalance: (val: boolean) => void;
  onChangeDate: (val: string) => void;
  onChangeNote: (val: string) => void;
  onSubmit: () => void;
}

export function SavingsEntryFormModal({
  visible,
  entryGoal,
  entryAction,
  entryAmount,
  entryAffectBalance,
  entryDate,
  entryNote,
  entryModalError,
  submittingEntry,
  onClose,
  onChangeAmount,
  onChangeAffectBalance,
  onChangeDate,
  onChangeNote,
  onSubmit,
}: SavingsEntryFormModalProps) {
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
          testID="savings-entry-modal"
          style={[
            styles.modalCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.modalHeader}>
            <Text style={[typography.section, { color: colors.text }]}>
              {entryAction === 'deposit'
                ? 'Setor ke tabungan'
                : 'Tarik dari tabungan'}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tutup modal transaksi tabungan"
              testID="close-savings-entry-modal-btn"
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
            {entryGoal ? (
              <View
                style={[
                  styles.entryGoalSummary,
                  {
                    backgroundColor: colors.raised,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[typography.bodyMedium, { color: colors.text }]}
                >
                  {entryGoal.name}
                </Text>
                <Text style={[typography.small, { color: colors.muted }]}>
                  Saldo saat ini:{' '}
                  <Text style={[typography.amountRow, { color: colors.text }]}>
                    {formatRupiah(entryGoal.current_amount)}
                  </Text>
                </Text>
              </View>
            ) : null}

            {entryModalError ? (
              <View
                testID="savings-entry-modal-error"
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
                  {entryModalError}
                </Text>
              </View>
            ) : null}

            <NumericCurrencyInput
              testID="savings-entry-amount-input"
              label={
                entryAction === 'deposit' ? 'Nominal setor' : 'Nominal tarik'
              }
              value={entryAmount}
              onChangeValue={onChangeAmount}
            />

            <View
              style={[
                styles.switchCard,
                {
                  backgroundColor: colors.ground,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={styles.switchHeader}>
                <View style={styles.switchTextCol}>
                  <Text
                    style={[typography.smallMedium, { color: colors.text }]}
                  >
                    Pengaruhi Saldo Utama
                  </Text>
                  <Text style={[typography.meta, { color: colors.muted }]}>
                    {entryAffectBalance
                      ? 'Aktif: Setor mengurangi Saldo Utama dan Tarik menambahkannya kembali ke Saldo Utama.'
                      : 'Nonaktif: Hanya memperbarui saldo target tabungan tanpa mengubah Saldo Utama.'}
                  </Text>
                </View>
                <Switch
                  testID="savings-entry-affect-switch"
                  value={entryAffectBalance}
                  onValueChange={onChangeAffectBalance}
                  trackColor={{ false: colors.control, true: colors.primary }}
                  thumbColor={
                    entryAffectBalance ? colors.primaryText : colors.surface
                  }
                />
              </View>
            </View>

            <DatePickerField
              label="Tanggal"
              value={entryDate}
              onChange={onChangeDate}
              testID="savings-entry-date-picker"
            />

            <View style={styles.fieldGroup}>
              <Text style={[typography.smallMedium, { color: colors.text }]}>
                Catatan (opsional)
              </Text>
              <TextInput
                testID="savings-entry-note-input"
                value={entryNote}
                onChangeText={onChangeNote}
                placeholder="Contoh: Sisihan gaji bulan ini"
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

            <Pressable
              accessibilityRole="button"
              testID="submit-savings-entry-btn"
              disabled={submittingEntry}
              onPress={onSubmit}
              style={({ pressed }) => [
                styles.primaryBtnFull,
                {
                  backgroundColor: colors.primary,
                  opacity: pressed || submittingEntry ? 0.88 : 1,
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
                {submittingEntry
                  ? 'Menyimpan...'
                  : entryAction === 'deposit'
                    ? 'Simpan setoran'
                    : 'Simpan penarikan'}
              </Text>
            </Pressable>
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
  entryGoalSummary: {
    borderWidth: 1,
    borderRadius: radii.control,
    padding: spacing.space3,
    gap: 2,
  },
  switchCard: {
    borderWidth: 1,
    borderRadius: radii.control,
    padding: spacing.space3,
  },
  switchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.space3,
  },
  switchTextCol: {
    flex: 1,
    gap: 2,
  },
  primaryBtnFull: {
    minHeight: metrics.primaryButtonHeight,
    borderRadius: radii.button,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.space4,
    marginTop: spacing.space1,
  },
  primaryBtnText: {
    fontFamily: fontFamilies.semiBold,
  },
});
