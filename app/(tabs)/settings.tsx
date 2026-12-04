import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useAppLock } from '../../src/context/LockContext';
import { useAppTheme } from '../../src/context/ThemeContext';
import { MonthSelectorBar } from '../../src/components/MonthSelectorBar';
import { PinKeypad } from '../../src/components/PinKeypad';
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
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');

  // PIN Setup / Change modal state
  const [pinModalMode, setPinModalMode] = useState<
    'none' | 'setup' | 'change_old' | 'change_new' | 'disable'
  >('none');
  const [tempOldPin, setTempOldPin] = useState<string>('');
  const [pinModalError, setPinModalError] = useState<string>('');

  const handleExportCsv = async () => {
    setStatusMessage('');
    setErrorMessage('');
    setExporting(true);
    try {
      await exportMonthlyReportCsv(exportMonth);
      setStatusMessage('Laporan CSV berhasil diekspor.');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal mengekspor laporan CSV.'
      );
    } finally {
      setExporting(false);
    }
  };

  const handleExportPdf = async () => {
    setStatusMessage('');
    setErrorMessage('');
    setExporting(true);
    try {
      await exportMonthlyReportPdf(exportMonth);
      setStatusMessage('Laporan PDF berhasil disiapkan.');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal mengekspor laporan PDF.'
      );
    } finally {
      setExporting(false);
    }
  };

  const handlePinAction = async (enteredPin: string) => {
    setPinModalError('');
    try {
      if (pinModalMode === 'setup') {
        await setupPin(enteredPin);
        setPinModalMode('none');
        setStatusMessage('Kunci PIN berhasil diaktifkan.');
      } else if (pinModalMode === 'change_old') {
        setTempOldPin(enteredPin);
        setPinModalMode('change_new');
      } else if (pinModalMode === 'change_new') {
        const success = await changePin(tempOldPin, enteredPin);
        if (success) {
          setPinModalMode('none');
          setTempOldPin('');
          setStatusMessage('PIN berhasil diperbarui.');
        } else {
          setPinModalMode('change_old');
          setTempOldPin('');
          setPinModalError('PIN lama tidak cocok. Masukkan PIN lama lagi.');
        }
      } else if (pinModalMode === 'disable') {
        const success = await disablePin(enteredPin);
        if (success) {
          setPinModalMode('none');
          setStatusMessage('Kunci PIN dinonaktifkan.');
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

          {statusMessage ? (
            <View
              testID="settings-status-banner"
              style={[
                styles.banner,
                { backgroundColor: colors.positivePillBg },
              ]}
            >
              <Feather
                name="check-circle"
                size={16}
                color={colors.positivePillInk}
              />
              <Text
                style={[
                  typography.smallMedium,
                  styles.bannerText,
                  { color: colors.positivePillInk },
                ]}
              >
                {statusMessage}
              </Text>
            </View>
          ) : null}

          {errorMessage ? (
            <View
              testID="settings-error-banner"
              style={[
                styles.banner,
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
                  styles.bannerText,
                  { color: colors.dangerPillInk },
                ]}
              >
                {errorMessage}
              </Text>
            </View>
          ) : null}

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
                <Feather name="file-text" size={18} color={colors.accent} />
              </View>
              <View style={styles.cardHeaderCol}>
                <Text style={[typography.section, { color: colors.text }]}>
                  Ekspor laporan bulanan
                </Text>
                <Text style={[typography.small, { color: colors.muted }]}>
                  Pilih periode bulan dan simpan atau bagikan laporan keuangan Anda
                </Text>
              </View>
            </View>

            <MonthSelectorBar
              monthYear={exportMonth}
              onChangeMonthYear={setExportMonth}
            />

            <View style={styles.exportButtonsRow}>
              <Pressable
                accessibilityRole="button"
                testID="export-csv-btn"
                disabled={exporting}
                onPress={handleExportCsv}
                style={({ pressed }) => [
                  styles.exportBtn,
                  {
                    backgroundColor: colors.raised,
                    borderColor: colors.border,
                    opacity: pressed || exporting ? 0.85 : 1,
                  },
                ]}
              >
                <Feather name="file-text" size={18} color={colors.text} />
                <Text
                  style={[typography.smallMedium, { color: colors.text }]}
                >
                  Ekspor CSV
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                testID="export-pdf-btn"
                disabled={exporting}
                onPress={handleExportPdf}
                style={({ pressed }) => [
                  styles.exportBtn,
                  {
                    backgroundColor: colors.primary,
                    borderColor: colors.primary,
                    opacity: pressed || exporting ? 0.88 : 1,
                  },
                ]}
              >
                <Feather
                  name="printer"
                  size={18}
                  color={colors.primaryText}
                />
                <Text
                  style={[
                    typography.smallMedium,
                    { color: colors.primaryText },
                  ]}
                >
                  Cetak / PDF
                </Text>
              </Pressable>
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
                <Feather name="shield" size={18} color={colors.accent} />
              </View>
              <View style={styles.cardHeaderCol}>
                <Text style={[typography.section, { color: colors.text }]}>
                  Keamanan & privasi
                </Text>
                <Text style={[typography.meta, { color: colors.muted }]}>
                  Proteksi akses catatan keuangan lokal
                </Text>
              </View>
            </View>

            <View style={styles.switchRow}>
              <View style={styles.switchInfo}>
                <Text
                  style={[typography.bodyMedium, { color: colors.text }]}
                >
                  Kunci aplikasi dengan PIN
                </Text>
                <Text style={[typography.meta, { color: colors.muted }]}>
                  {isPinSet
                    ? 'PIN aktif. Aplikasi akan terkunci saat dibuka.'
                    : 'Aplikasi belum diamankan dengan kode PIN.'}
                </Text>
              </View>

              <Switch
                testID="pin-lock-switch"
                value={isPinSet}
                onValueChange={(val) => {
                  if (val) {
                    setPinModalMode('setup');
                  } else {
                    setPinModalMode('disable');
                  }
                }}
                trackColor={{ false: colors.control, true: colors.primary }}
                thumbColor={isPinSet ? colors.primaryText : colors.surface}
              />
            </View>

            {isPinSet ? (
              <View style={styles.securitySubActions}>
                <Pressable
                  accessibilityRole="button"
                  testID="change-pin-btn"
                  onPress={() => setPinModalMode('change_old')}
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
                    <Feather name="key" size={18} color={colors.text} />
                    <Text
                      numberOfLines={1}
                      style={[typography.bodyMedium, { color: colors.text }]}
                    >
                      Ubah kode PIN
                    </Text>
                  </View>
                  <Feather name="chevron-right" size={18} color={colors.muted} />
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  testID="lock-now-btn"
                  onPress={lockApp}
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
                    <Feather name="lock" size={18} color={colors.text} />
                    <Text
                      numberOfLines={1}
                      style={[typography.bodyMedium, { color: colors.text }]}
                    >
                      Kunci aplikasi sekarang
                    </Text>
                  </View>
                  <Feather name="chevron-right" size={18} color={colors.muted} />
                </Pressable>
              </View>
            ) : null}

            {isPinSet && isBiometricSupported ? (
              <View
                style={[
                  styles.switchRow,
                  styles.subSwitchRow,
                  { borderTopColor: colors.rule },
                ]}
              >
                <View style={styles.switchInfo}>
                  <Text
                    style={[typography.bodyMedium, { color: colors.text }]}
                  >
                    Buka kunci dengan Biometrik
                  </Text>
                  <Text style={[typography.meta, { color: colors.muted }]}>
                    Gunakan sensor sidik jari atau wajah
                  </Text>
                </View>

                <Switch
                  testID="biometric-switch"
                  value={isBiometricEnabled}
                  onValueChange={async (val) => {
                    setErrorMessage('');
                    try {
                      await toggleBiometric(val);
                    } catch (err) {
                      setErrorMessage(
                        err instanceof Error
                          ? err.message
                          : 'Gagal mengubah pengaturan biometrik.'
                      );
                    }
                  }}
                  trackColor={{
                    false: colors.control,
                    true: colors.primary,
                  }}
                  thumbColor={
                    isBiometricEnabled ? colors.primaryText : colors.surface
                  }
                />
              </View>
            ) : null}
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
                <Feather name="info" size={18} color={colors.accent} />
              </View>
              <View style={styles.cardHeaderCol}>
                <Text style={[typography.section, { color: colors.text }]}>
                  Tentang Uangku
                </Text>
                <Text style={[typography.meta, { color: colors.muted }]}>
                  Versi 1.0.0 (100% Offline Aplikasi Mobile Mandiri)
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

      <Modal
        visible={pinModalMode !== 'none'}
        transparent
        animationType="fade"
        onRequestClose={() => setPinModalMode('none')}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setPinModalMode('none')}
          />
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[typography.section, { color: colors.text }]}>
                {pinModalMode === 'setup'
                  ? 'Atur PIN 4 Digit Baru'
                  : pinModalMode === 'change_old'
                  ? 'Masukkan PIN Lama'
                  : pinModalMode === 'change_new'
                  ? 'Masukkan PIN Baru'
                  : 'Konfirmasi PIN untuk Nonaktifkan'}
              </Text>
              <Pressable
                accessibilityRole="button"
                testID="close-pin-modal-btn"
                onPress={() => setPinModalMode('none')}
                style={styles.modalCloseBtn}
              >
                <Feather name="x" size={20} color={colors.text} />
              </Pressable>
            </View>

            <PinKeypad
              testID="settings-pin-keypad"
              pinLength={4}
              onComplete={handlePinAction}
              errorMessage={pinModalError}
              resetKey={pinModalMode}
            />
          </View>
        </View>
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
    gap: 2,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.space2,
    padding: spacing.space3,
    borderRadius: radii.control,
  },
  bannerText: {
    flex: 1,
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
  exportButtonsRow: {
    flexDirection: 'row',
    gap: spacing.space3,
  },
  exportBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.space2,
    borderWidth: 1,
    borderRadius: radii.pill,
    minHeight: metrics.secondaryButtonHeight,
    paddingHorizontal: spacing.space3,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.space3,
  },
  subSwitchRow: {
    paddingTop: spacing.space3,
    borderTopWidth: 1,
  },
  switchInfo: {
    flex: 1,
    gap: 2,
  },
  securitySubActions: {
    flexDirection: 'column',
    gap: spacing.space2,
    width: '100%',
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
    maxWidth: 420,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.space5,
    gap: spacing.space3,
    elevation: 6,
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
});
