import React, { useCallback, useState } from 'react';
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
import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../../src/context/ThemeContext';
import { DatePickerField } from '../../src/components/DatePickerField';
import { EmptyStateView } from '../../src/components/EmptyStateView';
import { NumericCurrencyInput } from '../../src/components/NumericCurrencyInput';
import { SavingsGoalCard } from '../../src/components/SavingsGoalCard';
import {
  addSavingsEntry,
  createSavingsGoal,
  deleteSavingsGoal,
  getSavingsEntries,
  getSavingsGoals,
  updateSavingsGoal,
} from '../../src/db/repositories/savingsRepo';
import { CATEGORY_COLOR_KEYS } from '../../src/theme/colors';
import { metrics, radii, spacing } from '../../src/theme/spacing';
import { fontFamilies, typography } from '../../src/theme/typography';
import { formatRupiah } from '../../src/utils/currency';
import {
  formatShortDateId,
  getTodayDateString,
  isValidDateString,
} from '../../src/utils/date';
import type {
  CategoryColorKey,
  SavingsAction,
  SavingsEntry,
  SavingsGoal,
} from '../../src/types/models';

const SAVINGS_ICONS: Array<keyof typeof Feather.glyphMap> = [
  'target',
  'shield',
  'home',
  'briefcase',
  'gift',
  'heart',
  'trending-up',
  'book-open',
];

export default function SavingsScreen() {
  const { colors, categoryHues } = useAppTheme();

  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string>('');

  const [goalModalVisible, setGoalModalVisible] = useState<boolean>(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [goalName, setGoalName] = useState<string>('');
  const [targetAmount, setTargetAmount] = useState<number>(0);
  const [initialAmount, setInitialAmount] = useState<number>(0);
  const [defaultAffectBalance, setDefaultAffectBalance] = useState<boolean>(true);
  const [deadline, setDeadline] = useState<string>('');
  const [colorKey, setColorKey] = useState<CategoryColorKey>('green');
  const [iconName, setIconName] = useState<string>('target');
  const [goalEntries, setGoalEntries] = useState<SavingsEntry[]>([]);
  const [entriesLoading, setEntriesLoading] = useState<boolean>(false);
  const [goalModalError, setGoalModalError] = useState<string>('');
  const [savingGoal, setSavingGoal] = useState<boolean>(false);
  const [confirmDeleteGoal, setConfirmDeleteGoal] = useState<boolean>(false);

  const [entryModalVisible, setEntryModalVisible] = useState<boolean>(false);
  const [entryGoal, setEntryGoal] = useState<SavingsGoal | null>(null);
  const [entryAction, setEntryAction] = useState<SavingsAction>('deposit');
  const [entryAmount, setEntryAmount] = useState<number>(0);
  const [entryAffectBalance, setEntryAffectBalance] = useState<boolean>(true);
  const [entryDate, setEntryDate] = useState<string>(() => getTodayDateString());
  const [entryNote, setEntryNote] = useState<string>('');
  const [entryModalError, setEntryModalError] = useState<string>('');
  const [submittingEntry, setSubmittingEntry] = useState<boolean>(false);

  const loadGoals = useCallback(async () => {
    setLoadError('');
    try {
      const rows = await getSavingsGoals();
      setGoals(rows);
    } catch {
      setLoadError('Gagal membaca data tabungan dari penyimpanan perangkat.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadGoals();
    }, [loadGoals])
  );

  const openCreateGoalModal = () => {
    setEditingGoal(null);
    setGoalName('');
    setTargetAmount(0);
    setInitialAmount(0);
    setDefaultAffectBalance(true);
    setDeadline('');
    setColorKey('green');
    setIconName('target');
    setGoalEntries([]);
    setEntriesLoading(false);
    setGoalModalError('');
    setConfirmDeleteGoal(false);
    setGoalModalVisible(true);
  };

  const openEditGoalModal = async (goal: SavingsGoal) => {
    setEditingGoal(goal);
    setGoalName(goal.name);
    setTargetAmount(goal.target_amount);
    setInitialAmount(0);
    setDefaultAffectBalance(goal.default_affect_balance === 1);
    setDeadline(goal.deadline ?? '');
    setColorKey(goal.color_key);
    setIconName(goal.icon_name || 'target');
    setGoalModalError('');
    setConfirmDeleteGoal(false);
    setGoalEntries([]);
    setEntriesLoading(true);
    setGoalModalVisible(true);

    try {
      const entries = await getSavingsEntries(goal.id);
      setGoalEntries(entries);
    } catch {
      setGoalEntries([]);
    } finally {
      setEntriesLoading(false);
    }
  };

  const closeGoalModal = () => {
    setGoalModalVisible(false);
    setEditingGoal(null);
    setGoalModalError('');
    setConfirmDeleteGoal(false);
  };

  const handleSaveGoal = async () => {
    setGoalModalError('');
    const trimmedName = goalName.trim();
    if (!trimmedName) {
      setGoalModalError('Nama target tabungan wajib diisi.');
      return;
    }
    if (targetAmount <= 0) {
      setGoalModalError('Masukkan target nominal lebih dari Rp0.');
      return;
    }
    if (deadline.trim() && !isValidDateString(deadline.trim())) {
      setGoalModalError('Format tanggal target tidak valid.');
      return;
    }

    setSavingGoal(true);
    try {
      if (editingGoal) {
        await updateSavingsGoal(editingGoal.id, {
          name: trimmedName,
          target_amount: targetAmount,
          color_key: colorKey,
          icon_name: iconName,
          default_affect_balance: defaultAffectBalance,
          deadline: deadline.trim() || null,
        });
      } else {
        await createSavingsGoal({
          name: trimmedName,
          target_amount: targetAmount,
          initial_amount: initialAmount,
          color_key: colorKey,
          icon_name: iconName,
          default_affect_balance: defaultAffectBalance,
          deadline: deadline.trim() || null,
        });
      }
      closeGoalModal();
      await loadGoals();
    } catch (err) {
      setGoalModalError(
        err instanceof Error ? err.message : 'Gagal menyimpan target tabungan.'
      );
    } finally {
      setSavingGoal(false);
    }
  };

  const handleDeleteGoal = async () => {
    if (!editingGoal) return;
    setSavingGoal(true);
    setGoalModalError('');
    try {
      await deleteSavingsGoal(editingGoal.id);
      closeGoalModal();
      await loadGoals();
    } catch (err) {
      setGoalModalError(
        err instanceof Error ? err.message : 'Gagal menghapus target tabungan.'
      );
    } finally {
      setSavingGoal(false);
    }
  };

  const openEntryModal = (goal: SavingsGoal, action: SavingsAction) => {
    setEntryGoal(goal);
    setEntryAction(action);
    setEntryAmount(0);
    setEntryAffectBalance(goal.default_affect_balance === 1);
    setEntryDate(getTodayDateString());
    setEntryNote('');
    setEntryModalError('');
    setEntryModalVisible(true);
  };

  const closeEntryModal = () => {
    setEntryModalVisible(false);
    setEntryGoal(null);
    setEntryModalError('');
  };

  const handleSubmitEntry = async () => {
    if (!entryGoal) return;
    setEntryModalError('');

    if (entryAmount <= 0) {
      setEntryModalError('Masukkan nominal lebih dari Rp0.');
      return;
    }
    if (entryAction === 'withdraw' && entryAmount > entryGoal.current_amount) {
      setEntryModalError('Nominal penarikan melebihi saldo tabungan saat ini.');
      return;
    }
    if (!isValidDateString(entryDate.trim())) {
      setEntryModalError('Pilih tanggal transaksi tabungan yang valid.');
      return;
    }

    setSubmittingEntry(true);
    try {
      await addSavingsEntry({
        goal_id: entryGoal.id,
        action: entryAction,
        amount: entryAmount,
        affect_main_balance: entryAffectBalance,
        entry_date: entryDate.trim(),
        note: entryNote.trim(),
      });
      closeEntryModal();
      await loadGoals();
    } catch (err) {
      setEntryModalError(
        err instanceof Error ? err.message : 'Gagal menyimpan transaksi tabungan.'
      );
    } finally {
      setSubmittingEntry(false);
    }
  };

  const totalSaved = goals.reduce((sum, g) => sum + g.current_amount, 0);
  const totalTarget = goals.reduce((sum, g) => sum + g.target_amount, 0);
  const completedGoalsCount = goals.filter(
    (g) => g.target_amount > 0 && g.current_amount >= g.target_amount
  ).length;
  const overallPercent =
    totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeArea, { backgroundColor: colors.ground }]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.contentColumn}>
          <View style={styles.header}>
            <View style={styles.headerTitleGroup}>
              <Text
                testID="savings-header-title"
                style={[typography.title, { color: colors.text }]}
              >
                Tabungan
              </Text>
              <Text style={[typography.small, { color: colors.muted }]}>
                Target & celengan pribadi
              </Text>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tambah target tabungan"
              testID="add-savings-goal-btn"
              onPress={openCreateGoalModal}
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
                Target
              </Text>
            </Pressable>
          </View>

          <View
            testID="savings-hero-card"
            style={[
              styles.heroCard,
              {
                backgroundColor: colors.heroSurface,
                borderColor: colors.heroBorder,
              },
            ]}
          >
            <View style={styles.heroTopRow}>
              <Text style={[typography.small, { color: colors.heroMuted }]}>
                Total dana tabungan
              </Text>
              <View
                style={[
                  styles.heroCountPill,
                  {
                    backgroundColor: colors.heroSubSurface,
                    borderColor: colors.heroBorder,
                  },
                ]}
              >
                <Text
                  testID="savings-active-count"
                  style={[typography.metaTabular, { color: colors.heroText }]}
                >
                  {goals.length} target aktif
                </Text>
              </View>
            </View>

            <Text
              testID="savings-total-amount"
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[typography.kpiLead, { color: colors.heroText }]}
            >
              {formatRupiah(totalSaved)}
            </Text>

            <View
              style={[
                styles.heroTrack,
                { backgroundColor: 'rgba(18, 20, 19, 0.10)' },
              ]}
            >
              {overallPercent > 0 ? (
                <View
                  style={[
                    styles.heroFill,
                    {
                      width: `${overallPercent}%`,
                      backgroundColor: '#65A30D',
                    },
                  ]}
                />
              ) : null}
            </View>

            <View style={styles.heroSubRow}>
              <View
                style={[
                  styles.heroSubBox,
                  {
                    backgroundColor: colors.heroSubSurface,
                    borderColor: colors.heroBorder,
                  },
                ]}
              >
                <Text style={[typography.meta, { color: colors.heroMuted }]}>
                  Total target
                </Text>
                <Text
                  numberOfLines={1}
                  style={[typography.amountRow, { color: colors.heroText }]}
                >
                  {formatRupiah(totalTarget)}
                </Text>
              </View>

              <View
                style={[
                  styles.heroSubBox,
                  {
                    backgroundColor: colors.heroSubSurface,
                    borderColor: colors.heroBorder,
                  },
                ]}
              >
                <Text style={[typography.meta, { color: colors.heroMuted }]}>
                  Tercapai
                </Text>
                <Text
                  numberOfLines={1}
                  style={[typography.amountRow, { color: colors.heroText }]}
                >
                  {completedGoalsCount} / {goals.length} ({overallPercent}%)
                </Text>
              </View>
            </View>
          </View>

          {loading ? (
            <View
              accessibilityLabel="Memuat data tabungan"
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
              testID="savings-error-box"
              style={[
                styles.errorStateCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.dangerBorder,
                },
              ]}
            >
              <Feather name="alert-circle" size={20} color={colors.dangerText} />
              <Text
                style={[
                  typography.small,
                  styles.errorStateText,
                  { color: colors.text },
                ]}
              >
                {loadError}
              </Text>
              <Pressable
                accessibilityRole="button"
                testID="savings-retry-btn"
                onPress={loadGoals}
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
          ) : goals.length === 0 ? (
            <EmptyStateView
              testID="empty-savings-view"
              iconName="target"
              title="Belum ada target tabungan"
              description="Tetapkan target tabungan untuk dana darurat, barang impian, atau rencana khusus Anda."
              actionLabel="Buat target tabungan"
              onActionPress={openCreateGoalModal}
            />
          ) : (
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeaderRow}>
                <Text style={[typography.section, { color: colors.text }]}>
                  Daftar target tabungan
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
                    {goals.length}
                  </Text>
                </View>
              </View>

              <View style={styles.goalList}>
                {goals.map((goal) => (
                  <SavingsGoalCard
                    key={goal.id}
                    goal={goal}
                    onDeposit={(g) => openEntryModal(g, 'deposit')}
                    onWithdraw={(g) => openEntryModal(g, 'withdraw')}
                    onEdit={openEditGoalModal}
                  />
                ))}
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      <Modal
        visible={goalModalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeGoalModal}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <Pressable style={styles.modalBackdrop} onPress={closeGoalModal} />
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
                onPress={closeGoalModal}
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
                  onChangeText={(val) => {
                    setGoalName(val);
                    if (goalModalError) setGoalModalError('');
                  }}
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
                onChangeValue={(val) => {
                  setTargetAmount(val);
                  if (goalModalError) setGoalModalError('');
                }}
                quickAmounts={[50000, 100000, 500000, 1000000]}
              />

              {!editingGoal ? (
                <NumericCurrencyInput
                  testID="savings-initial-input"
                  label="Saldo awal (opsional)"
                  value={initialAmount}
                  onChangeValue={(val) => {
                    setInitialAmount(val);
                    if (goalModalError) setGoalModalError('');
                  }}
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
                    onPress={() => setDefaultAffectBalance(true)}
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
                    onPress={() => setDefaultAffectBalance(false)}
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
                onChange={(val) => {
                  setDeadline(val);
                  if (goalModalError) setGoalModalError('');
                }}
                testID="savings-deadline-picker"
              />

              <View style={styles.fieldGroup}>
                <Text style={[typography.smallMedium, { color: colors.text }]}>
                  Warna target
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.swatchRow}
                >
                  {CATEGORY_COLOR_KEYS.map((key) => {
                    const hue = categoryHues[key];
                    const selected = key === colorKey;
                    return (
                      <Pressable
                        key={key}
                        accessibilityRole="button"
                        accessibilityLabel={`Warna ${hue.label}`}
                        accessibilityState={{ selected }}
                        testID={`savings-color-${key}`}
                        onPress={() => setColorKey(key)}
                        style={[
                          styles.colorSwatch,
                          {
                            backgroundColor: hue.bg,
                            borderColor: selected ? hue.ink : colors.border,
                            borderWidth: selected ? 2 : 1,
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.colorSwatchInner,
                            { backgroundColor: hue.ink },
                          ]}
                        />
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[typography.smallMedium, { color: colors.text }]}>
                  Ikon target
                </Text>
                <View style={styles.iconGrid}>
                  {SAVINGS_ICONS.map((ic) => {
                    const selected = ic === iconName;
                    return (
                      <Pressable
                        key={ic}
                        accessibilityRole="button"
                        accessibilityLabel={`Ikon ${ic}`}
                        accessibilityState={{ selected }}
                        testID={`savings-icon-${ic}`}
                        onPress={() => setIconName(ic)}
                        style={[
                          styles.iconOption,
                          {
                            backgroundColor: selected
                              ? colors.accentSoft
                              : colors.ground,
                            borderColor: selected
                              ? colors.accent
                              : colors.border,
                          },
                        ]}
                      >
                        <Feather
                          name={ic}
                          size={18}
                          color={selected ? colors.accentInk : colors.text}
                        />
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {!confirmDeleteGoal ? (
                <View style={styles.modalActionRow}>
                  {editingGoal ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Hapus target tabungan"
                      testID="delete-savings-goal-btn"
                      disabled={savingGoal}
                      onPress={() => setConfirmDeleteGoal(true)}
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
                    onPress={handleSaveGoal}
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
              ) : (
                <View
                  testID="savings-confirm-delete-box"
                  style={[
                    styles.confirmBox,
                    {
                      backgroundColor: colors.ground,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={[typography.smallMedium, { color: colors.text }]}>
                    Hapus target tabungan &quot;{editingGoal?.name}&quot; beserta seluruh riwayat setornya?
                  </Text>
                  <View style={styles.confirmBtnRow}>
                    <Pressable
                      accessibilityRole="button"
                      testID="cancel-delete-savings-goal-btn"
                      onPress={() => setConfirmDeleteGoal(false)}
                      style={[
                        styles.confirmSecondaryBtn,
                        { borderColor: colors.control },
                      ]}
                    >
                      <Text style={[typography.smallMedium, { color: colors.text }]}>
                        Batal
                      </Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      testID="confirm-delete-savings-goal-btn"
                      disabled={savingGoal}
                      onPress={handleDeleteGoal}
                      style={[
                        styles.confirmDeleteBtn,
                        { backgroundColor: '#B91C1C' },
                      ]}
                    >
                      <Text style={[typography.smallMedium, { color: '#FFFFFF' }]}>
                        {savingGoal ? 'Menghapus...' : 'Ya, hapus'}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              )}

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

      <Modal
        visible={entryModalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeEntryModal}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <Pressable style={styles.modalBackdrop} onPress={closeEntryModal} />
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
                onPress={closeEntryModal}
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
                onChangeValue={(val) => {
                  setEntryAmount(val);
                  if (entryModalError) setEntryModalError('');
                }}
                quickAmounts={[10000, 25000, 50000, 100000]}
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
                    onValueChange={setEntryAffectBalance}
                    trackColor={{ false: colors.control, true: colors.primary }}
                    thumbColor={
                      entryAffectBalance ? colors.primaryText : colors.surface
                    }
                  />
                </View>
              </View>

              <DatePickerField
                label="Tanggal"
                showQuickChips
                value={entryDate}
                onChange={(val) => {
                  setEntryDate(val);
                  if (entryModalError) setEntryModalError('');
                }}
                testID="savings-entry-date-picker"
              />

              <View style={styles.fieldGroup}>
                <Text style={[typography.smallMedium, { color: colors.text }]}>
                  Catatan (opsional)
                </Text>
                <TextInput
                  testID="savings-entry-note-input"
                  value={entryNote}
                  onChangeText={setEntryNote}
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
                onPress={handleSubmitEntry}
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.space4,
    paddingTop: spacing.space3,
    paddingBottom: spacing.space8,
    alignItems: 'center',
  },
  contentColumn: {
    width: '100%',
    maxWidth: 680,
    gap: spacing.space5,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.space3,
  },
  headerTitleGroup: {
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
  heroCard: {
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.space5,
    gap: spacing.space3,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.space2,
  },
  heroCountPill: {
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.space3,
    paddingVertical: 3,
  },
  heroTrack: {
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
  },
  heroFill: {
    height: '100%',
    borderRadius: 5,
  },
  heroSubRow: {
    flexDirection: 'row',
    gap: spacing.space2,
  },
  heroSubBox: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radii.cardSubtle,
    paddingHorizontal: spacing.space3,
    paddingVertical: spacing.space2,
    gap: 2,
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
    width: '70%',
    borderRadius: radii.badge,
  },
  skeletonBarNarrow: {
    height: 14,
    width: '45%',
    borderRadius: radii.badge,
  },
  errorStateCard: {
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.space4,
    gap: spacing.space3,
    alignItems: 'flex-start',
  },
  errorStateText: {
    lineHeight: 20,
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
  goalList: {
    gap: spacing.space3,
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
  swatchRow: {
    flexDirection: 'row',
    gap: spacing.space3,
    paddingVertical: spacing.space1,
    paddingRight: spacing.space2,
    alignItems: 'center',
  },
  colorSwatch: {
    width: 44,
    height: 44,
    borderRadius: radii.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorSwatchInner: {
    width: 20,
    height: 20,
    borderRadius: radii.badge,
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.space2,
  },
  iconOption: {
    width: 44,
    height: 44,
    borderRadius: radii.control,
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
  primaryBtnFull: {
    minHeight: metrics.primaryButtonHeight,
    borderRadius: radii.button,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.space4,
    marginTop: spacing.space1,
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
});
