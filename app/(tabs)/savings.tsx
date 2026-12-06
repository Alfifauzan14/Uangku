import React, { useCallback, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../../src/context/ThemeContext';
import { AppDialog } from '../../src/components/AppDialog';
import { EmptyStateView } from '../../src/components/EmptyStateView';
import { SavingsEntryFormModal } from '../../src/components/savings/SavingsEntryFormModal';
import { SavingsGoalCard } from '../../src/components/SavingsGoalCard';
import { SavingsGoalFormModal } from '../../src/components/savings/SavingsGoalFormModal';
import {
  addSavingsEntry,
  createSavingsGoal,
  deleteSavingsGoal,
  getSavingsEntries,
  getSavingsGoals,
  updateSavingsGoal,
} from '../../src/db/repositories/savingsRepo';
import { metrics, radii, spacing } from '../../src/theme/spacing';
import { fontFamilies, typography } from '../../src/theme/typography';
import { formatRupiah } from '../../src/utils/currency';
import { getTodayDateString, isValidDateString } from '../../src/utils/date';
import type {
  CategoryColorKey,
  SavingsAction,
  SavingsEntry,
  SavingsGoal,
} from '../../src/types/models';

export default function SavingsScreen() {
  const { colors } = useAppTheme();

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

      <SavingsGoalFormModal
        visible={goalModalVisible}
        editingGoal={editingGoal}
        goalName={goalName}
        targetAmount={targetAmount}
        initialAmount={initialAmount}
        defaultAffectBalance={defaultAffectBalance}
        deadline={deadline}
        colorKey={colorKey}
        iconName={iconName}
        goalModalError={goalModalError}
        savingGoal={savingGoal}
        entriesLoading={entriesLoading}
        goalEntries={goalEntries}
        onClose={closeGoalModal}
        onChangeGoalName={(val) => {
          setGoalName(val);
          if (goalModalError) setGoalModalError('');
        }}
        onChangeTargetAmount={(val) => {
          setTargetAmount(val);
          if (goalModalError) setGoalModalError('');
        }}
        onChangeInitialAmount={(val) => {
          setInitialAmount(val);
          if (goalModalError) setGoalModalError('');
        }}
        onChangeDefaultAffectBalance={setDefaultAffectBalance}
        onChangeDeadline={(val) => {
          setDeadline(val);
          if (goalModalError) setGoalModalError('');
        }}
        onChangeColorKey={setColorKey}
        onChangeIconName={setIconName}
        onRequestDelete={() => setConfirmDeleteGoal(true)}
        onSave={handleSaveGoal}
      />

      <SavingsEntryFormModal
        visible={entryModalVisible}
        entryGoal={entryGoal}
        entryAction={entryAction}
        entryAmount={entryAmount}
        entryAffectBalance={entryAffectBalance}
        entryDate={entryDate}
        entryNote={entryNote}
        entryModalError={entryModalError}
        submittingEntry={submittingEntry}
        onClose={closeEntryModal}
        onChangeAmount={(val) => {
          setEntryAmount(val);
          if (entryModalError) setEntryModalError('');
        }}
        onChangeAffectBalance={setEntryAffectBalance}
        onChangeDate={(val) => {
          setEntryDate(val);
          if (entryModalError) setEntryModalError('');
        }}
        onChangeNote={setEntryNote}
        onSubmit={handleSubmitEntry}
      />

      <AppDialog
        visible={confirmDeleteGoal}
        testID="savings-confirm-delete-dialog"
        title="Hapus target tabungan?"
        message={
          editingGoal
            ? `Target "${editingGoal.name}" beserta seluruh riwayat setornya akan dihapus.`
            : undefined
        }
        icon="trash-2"
        tone="danger"
        showCancel
        cancelLabel="Batal"
        confirmLabel="Ya, hapus"
        cancelTestID="cancel-delete-savings-goal-btn"
        confirmTestID="confirm-delete-savings-goal-btn"
        confirmLoading={savingGoal}
        onCancel={() => setConfirmDeleteGoal(false)}
        onConfirm={handleDeleteGoal}
      />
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
});
