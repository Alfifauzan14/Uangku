import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useAppLock } from '../../src/context/LockContext';
import { useAppTheme } from '../../src/context/ThemeContext';
import { AppDialog } from '../../src/components/AppDialog';
import {
  PinSetupModal,
  type PinModalMode,
} from '../../src/components/settings/PinSetupModal';
import { SettingsExportCard } from '../../src/components/settings/SettingsExportCard';
import { SettingsSecurityCard } from '../../src/components/settings/SettingsSecurityCard';
import { metrics, radii, spacing } from '../../src/theme/spacing';
import { typography } from '../../src/theme/typography';
import { getCurrentMonthYear } from '../../src/utils/date';
import {
  exportMonthlyReportCsv,
  exportMonthlyReportPdf,
} from '../../src/utils/exporter';
import type { ThemeMode } from '../../src/types/models';

export default function SettingsScreen() {
  const { colors, themeMode, setThemeMode } = useAppTheme();
  const {
    isPinSet,
    isBiometricSupported,
    isBiometricEnabled,
    setupPin,
    changePin,
    disablePin,
    toggleBiometric,
    lockApp,
  } = useAppLock();
  const router = useRouter();

  const [exportMonth, setExportMonth] = useState<string>(() =>
    getCurrentMonthYear()
  );
  const [exporting, setExporting] = useState<boolean>(false);
  const [alert, setAlert] = useState<{
    title: string;
    message: string;
    tone: 'success' | 'danger';
  } | null>(null);
  const [recoveryCode, setRecoveryCode] = useState<string>('');

  // PIN Setup / Change modal state
  const [pinModalMode, setPinModalMode] = useState<PinModalMode>('none');
  const [tempOldPin, setTempOldPin] = useState<string>('');
  const [pinModalError, setPinModalError] = useState<string>('');

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      await exportMonthlyReportCsv(exportMonth);
      setAlert({
        title: 'Ekspor berhasil',
        message: 'Laporan CSV berhasil diekspor.',
        tone: 'success',
      });
    } catch (err) {
      setAlert({
        title: 'Ekspor gagal',
        message:
          err instanceof Error
            ? err.message
            : 'Gagal mengekspor laporan CSV.',
        tone: 'danger',
      });
    } finally {
      setExporting(false);
    }
  };

  const handleExportPdf = async () => {
    setExporting(true);
    try {
      await exportMonthlyReportPdf(exportMonth);
      setAlert({
        title: 'Ekspor berhasil',
        message: 'Laporan PDF berhasil disiapkan.',
        tone: 'success',
      });
    } catch (err) {
      setAlert({
        title: 'Ekspor gagal',
        message:
          err instanceof Error
            ? err.message
            : 'Gagal mengekspor laporan PDF.',
        tone: 'danger',
      });
    } finally {
      setExporting(false);
    }
  };

  const handlePinAction = async (enteredPin: string) => {
    setPinModalError('');
    try {
      if (pinModalMode === 'setup') {
        const code = await setupPin(enteredPin);
        setPinModalMode('none');
        setRecoveryCode(code);
      } else if (pinModalMode === 'change_old') {
        setTempOldPin(enteredPin);
        setPinModalMode('change_new');
      } else if (pinModalMode === 'change_new') {
        const code = await changePin(tempOldPin, enteredPin);
        if (code) {
          setPinModalMode('none');
          setTempOldPin('');
          setRecoveryCode(code);
        } else {
          setPinModalMode('change_old');
          setTempOldPin('');
          setPinModalError('PIN lama tidak cocok. Masukkan PIN lama lagi.');
        }
      } else if (pinModalMode === 'disable') {
        const success = await disablePin(enteredPin);
        if (success) {
          setPinModalMode('none');
          setAlert({
            title: 'PIN dinonaktifkan',
            message: 'Kunci PIN berhasil dimatikan.',
            tone: 'success',
          });
        } else {
          setPinModalError('PIN salah. Gagal menonaktifkan.');
        }
      }
    } catch (err) {
      setPinModalError(
        err instanceof Error ? err.message : 'Gagal memproses PIN.'
      );
    }
  };

  const THEME_OPTIONS: Array<{ key: ThemeMode; label: string; icon: keyof typeof Feather.glyphMap }> = [
    { key: 'light', label: 'Terang', icon: 'sun' },
    { key: 'dark', label: 'Gelap', icon: 'moon' },
    { key: 'system', label: 'Sistem', icon: 'smartphone' },
  ];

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
            <Text
              testID="settings-screen-title"
              style={[typography.title, { color: colors.text }]}
            >
              Pengaturan
            </Text>
            <Text style={[typography.small, { color: colors.muted }]}>
              Preferensi tampilan, ekspor, dan privasi aplikasi
            </Text>
          </View>

          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.sectionTitleRow}>
              <View
                style={[
                  styles.sectionIconCircle,
                  { backgroundColor: colors.raised },
                ]}
              >
                <Feather name="sun" size={18} color={colors.accent} />
              </View>
              <View style={styles.cardHeaderCol}>
                <Text style={[typography.section, { color: colors.text }]}>
                  Tampilan aplikasi
                </Text>
                <Text style={[typography.meta, { color: colors.muted }]}>
                  Pilih tema terang, gelap, atau ikuti sistem
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.themeTrack,
                { backgroundColor: colors.raised, borderColor: colors.border },
              ]}
            >
              {THEME_OPTIONS.map((opt) => {
                const isSelected = themeMode === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    accessibilityRole="button"
                    testID={`theme-option-${opt.key}`}
                    onPress={() => setThemeMode(opt.key)}
                    style={[
                      styles.themePill,
                      isSelected && { backgroundColor: colors.primary },
                    ]}
                  >
                    <Feather
                      name={opt.icon}
                      size={16}
                      color={isSelected ? colors.primaryText : colors.muted}
                    />
                    <Text
                      style={[
                        typography.smallMedium,
                        {
                          color: isSelected ? colors.primaryText : colors.text,
                        },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.sectionTitleRow}>
              <View
                style={[
                  styles.sectionIconCircle,
                  { backgroundColor: colors.raised },
                ]}
              >
                <Feather name="folder" size={18} color={colors.accent} />
              </View>
              <View style={styles.cardHeaderCol}>
                <Text style={[typography.section, { color: colors.text }]}>
                  Kategori transaksi
                </Text>
                <Text style={[typography.small, { color: colors.muted }]}>
                  Atur kategori pemasukan & pengeluaran
                </Text>
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              testID="settings-manage-categories-btn"
              onPress={() => router.push('/categories')}
              style={({ pressed }) => [
                styles.actionRowBtn,
                {
                  backgroundColor: colors.raised,
                  borderColor: colors.border,
                  opacity: pressed ? 0.88 : 1,
                },
              ]}
            >
              <View style={styles.actionBtnLeft}>
                <Feather name="grid" size={18} color={colors.text} />
                <Text
                  numberOfLines={1}
                  style={[typography.bodyMedium, { color: colors.text }]}
                >
                  Buka kelola kategori
                </Text>
              </View>
              <Feather name="chevron-right" size={18} color={colors.muted} />
            </Pressable>
          </View>

          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.sectionTitleRow}>
              <View
                style={[
                  styles.sectionIconCircle,
                  { backgroundColor: colors.raised },
                ]}
              >
                <Feather name="repeat" size={18} color={colors.accent} />
              </View>
              <View style={styles.cardHeaderCol}>
                <Text style={[typography.section, { color: colors.text }]}>
                  Transaksi berulang
                </Text>
                <Text style={[typography.small, { color: colors.muted }]}>
                  Jadwalkan pemasukan dan tagihan rutin
                </Text>
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              testID="settings-recurring-btn"
              onPress={() => router.push('/recurring')}
              style={({ pressed }) => [
                styles.actionRowBtn,
                {
                  backgroundColor: colors.raised,
                  borderColor: colors.border,
                  opacity: pressed ? 0.88 : 1,
                },
              ]}
            >
              <View style={styles.actionBtnLeft}>
                <Feather name="calendar" size={18} color={colors.text} />
                <Text
                  numberOfLines={1}
                  style={[typography.bodyMedium, { color: colors.text }]}
                >
                  Transaksi berulang
                </Text>
              </View>
              <Feather name="chevron-right" size={18} color={colors.muted} />
            </Pressable>
          </View>

          <SettingsExportCard
            exportMonth={exportMonth}
            exporting={exporting}
            onChangeMonth={setExportMonth}
            onExportCsv={handleExportCsv}
            onExportPdf={handleExportPdf}
          />

          <SettingsSecurityCard
            isPinSet={isPinSet}
            isBiometricSupported={isBiometricSupported}
            isBiometricEnabled={isBiometricEnabled}
            onOpenPinModal={setPinModalMode}
            onLockNow={lockApp}
            onToggleBiometric={toggleBiometric}
            onBiometricError={(message) =>
              setAlert({
                title: 'Biometrik gagal',
                message,
                tone: 'danger',
              })
            }
          />

          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.sectionTitleRow}>
              <View
                style={[
                  styles.sectionIconCircle,
                  { backgroundColor: colors.raised },
                ]}
              >
                <Feather name="info" size={18} color={colors.accent} />
              </View>
              <View style={styles.cardHeaderCol}>
                <Text style={[typography.section, { color: colors.text }]}>
                  Tentang Uangku
                </Text>
                <Text style={[typography.meta, { color: colors.muted }]}>
                  Versi 1.0.1 (100% Offline Aplikasi Mobile Mandiri)
                </Text>
              </View>
            </View>
            <Text style={[typography.meta, { color: colors.faint }]}>
              Seluruh catatan keuangan Anda disimpan secara privat di dalam
              memori telepon Anda tanpa mengirim data ke server luar mana pun.
            </Text>
          </View>
        </View>
      </ScrollView>

      <PinSetupModal
        mode={pinModalMode}
        errorMessage={pinModalError}
        onClose={() => setPinModalMode('none')}
        onComplete={handlePinAction}
      />

      <AppDialog
        visible={alert !== null}
        testID="settings-alert-dialog"
        title={alert?.title}
        message={alert?.message}
        icon={alert?.tone === 'danger' ? 'alert-circle' : 'check-circle'}
        tone={alert?.tone === 'danger' ? 'danger' : 'success'}
        confirmLabel="Mengerti"
        confirmTestID="settings-alert-dialog-confirm-btn"
        onConfirm={() => setAlert(null)}
        onCancel={() => setAlert(null)}
      />

      <AppDialog
        visible={recoveryCode !== ''}
        testID="recovery-code-dialog"
        title="Simpan kode pemulihan"
        message="Kode ini hanya ditampilkan sekali. Gunakan untuk membuka aplikasi jika PIN lupa."
        icon="key"
        tone="warning"
        confirmLabel="Saya sudah menyimpan"
        confirmTestID="confirm-saved-recovery-code-btn"
        onConfirm={() => setRecoveryCode('')}
        onCancel={() => setRecoveryCode('')}
      >
        <View
          style={[
            styles.recoveryCodeBox,
            { backgroundColor: colors.raised, borderColor: colors.border },
          ]}
        >
          <Text
            selectable
            testID="recovery-code-display"
            style={[typography.title, { color: colors.text }]}
          >
            {recoveryCode}
          </Text>
        </View>
      </AppDialog>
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
    gap: 2,
  },
  card: {
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.space5,
    gap: spacing.space4,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.space3,
  },
  sectionIconCircle: {
    width: 38,
    height: 38,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  themeTrack: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: radii.pill,
    padding: 4,
    gap: 4,
  },
  themePill: {
    flex: 1,
    minHeight: 44,
    borderRadius: radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: spacing.space2,
  },
  cardHeaderCol: {
    flex: 1,
    gap: 2,
  },
  actionRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.space4,
    minHeight: metrics.minTouchTarget,
  },
  actionBtnLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.space3,
    flex: 1,
  },
  recoveryCodeBox: {
    borderWidth: 1,
    borderRadius: radii.control,
    paddingVertical: spacing.space4,
    paddingHorizontal: spacing.space3,
    alignItems: 'center',
  },
});
