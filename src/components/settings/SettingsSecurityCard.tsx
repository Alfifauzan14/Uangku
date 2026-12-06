import React from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../../context/ThemeContext';
import { metrics, radii, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import type { PinModalMode } from './PinSetupModal';

interface SettingsSecurityCardProps {
  isPinSet: boolean;
  isBiometricSupported: boolean;
  isBiometricEnabled: boolean;
  onOpenPinModal: (mode: PinModalMode) => void;
  onLockNow: () => void;
  onToggleBiometric: (enabled: boolean) => Promise<void>;
  onBiometricError: (message: string) => void;
}

export function SettingsSecurityCard({
  isPinSet,
  isBiometricSupported,
  isBiometricEnabled,
  onOpenPinModal,
  onLockNow,
  onToggleBiometric,
  onBiometricError,
}: SettingsSecurityCardProps) {
  const { colors } = useAppTheme();

  return (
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
          <Text style={[typography.bodyMedium, { color: colors.text }]}>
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
            onOpenPinModal(val ? 'setup' : 'disable');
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
            onPress={() => onOpenPinModal('change_old')}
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
            onPress={onLockNow}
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
            <Text style={[typography.bodyMedium, { color: colors.text }]}>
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
              try {
                await onToggleBiometric(val);
              } catch (err) {
                onBiometricError(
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
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.space4,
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
    borderRadius: radii.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeaderCol: {
    flex: 1,
    gap: 2,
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
});
