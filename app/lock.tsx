import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useAppLock } from '../src/context/LockContext';
import { useAppTheme } from '../src/context/ThemeContext';
import { AppDialog } from '../src/components/AppDialog';
import { PinKeypad } from '../src/components/PinKeypad';
import { metrics, radii, spacing } from '../src/theme/spacing';
import { typography } from '../src/theme/typography';

export default function LockScreen() {
  const { colors } = useAppTheme();
  const {
    pinLength,
    isBiometricEnabled,
    unlockWithPin,
    unlockWithRecoveryCode,
    unlockWithBiometric,
  } = useAppLock();
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [recoveryVisible, setRecoveryVisible] = useState<boolean>(false);
  const [recoveryCode, setRecoveryCode] = useState<string>('');
  const [recoveryError, setRecoveryError] = useState<string>('');
  const [recoverySubmitting, setRecoverySubmitting] = useState<boolean>(false);

  const handleCompletePin = async (enteredPin: string) => {
    setErrorMessage('');
    const result = await unlockWithPin(enteredPin);
    if (!result.success) {
      setErrorMessage(result.message ?? 'PIN salah. Silakan coba lagi.');
    }
  };

  const handleBiometric = async () => {
    setErrorMessage('');
    const success = await unlockWithBiometric();
    if (!success) {
      setErrorMessage('Verifikasi biometrik tidak berhasil.');
    }
  };

  const openRecovery = () => {
    setRecoveryCode('');
    setRecoveryError('');
    setRecoveryVisible(true);
  };

  const closeRecovery = () => {
    if (recoverySubmitting) return;
    setRecoveryVisible(false);
    setRecoveryCode('');
    setRecoveryError('');
  };

  const handleRecoverySubmit = async () => {
    setRecoveryError('');
    setRecoverySubmitting(true);
    try {
      const result = await unlockWithRecoveryCode(recoveryCode);
      if (result.success) {
        setRecoveryVisible(false);
        setRecoveryCode('');
        setErrorMessage('');
      } else {
        setRecoveryError(
          result.message ?? 'Kode pemulihan tidak cocok. Periksa kembali.'
        );
      }
    } finally {
      setRecoverySubmitting(false);
    }
  };

  return (
    <SafeAreaView
      testID="lock-screen"
      style={[styles.container, { backgroundColor: colors.ground }]}
    >
      <View style={styles.topSection}>
        <View
          style={[
            styles.iconCircle,
            {
              backgroundColor: colors.primary,
              borderColor: colors.border,
            },
          ]}
        >
          <Feather name="lock" size={26} color={colors.primaryText} />
        </View>
        <Text style={[typography.title, styles.centerText, { color: colors.text }]}>
          Uangku Terkunci
        </Text>
        <Text style={[typography.small, styles.centerText, { color: colors.muted }]}>
          Masukkan PIN {pinLength} digit untuk melanjutkan
        </Text>
      </View>

      <PinKeypad
        testID="app-lock-keypad"
        pinLength={pinLength}
        onComplete={handleCompletePin}
        showBiometric={isBiometricEnabled}
        onBiometricPress={handleBiometric}
        errorMessage={errorMessage}
      />

      <Pressable
        accessibilityRole="button"
        testID="forgot-pin-btn"
        onPress={openRecovery}
        style={({ pressed }) => [
          styles.forgotBtn,
          { opacity: pressed ? 0.7 : 1 },
        ]}
      >
        <Feather name="help-circle" size={16} color={colors.accent} />
        <Text style={[typography.smallMedium, { color: colors.accent }]}>
          Lupa PIN?
        </Text>
      </Pressable>

      <AppDialog
        visible={recoveryVisible}
        testID="recovery-unlock-dialog"
        title="Buka dengan kode pemulihan"
        message="Masukkan kode pemulihan 8 karakter yang Anda simpan saat mengaktifkan PIN."
        icon="key"
        showCancel
        confirmLabel="Buka kunci"
        cancelLabel="Batal"
        confirmTestID="recovery-unlock-submit-btn"
        cancelTestID="recovery-unlock-cancel-btn"
        confirmLoading={recoverySubmitting}
        onCancel={closeRecovery}
        onConfirm={handleRecoverySubmit}
      >
        <TextInput
          testID="recovery-code-input"
          value={recoveryCode}
          onChangeText={(value) => {
            setRecoveryCode(value.toUpperCase());
            if (recoveryError) setRecoveryError('');
          }}
          placeholder="XXXX-XXXX"
          placeholderTextColor={colors.faint}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={9}
          style={[
            typography.bodyMedium,
            styles.recoveryInput,
            {
              backgroundColor: colors.ground,
              borderColor: recoveryError ? colors.dangerText : colors.control,
              color: colors.text,
            },
          ]}
        />
        {recoveryError ? (
          <Text
            testID="recovery-unlock-error"
            style={[typography.meta, { color: colors.dangerText }]}
          >
            {recoveryError}
          </Text>
        ) : null}
      </AppDialog>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.space5,
    gap: spacing.space3,
  },
  topSection: {
    alignItems: 'center',
    gap: spacing.space2,
    maxWidth: 320,
  },
  centerText: {
    textAlign: 'center',
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.space2,
  },
  forgotBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.space2,
    minHeight: metrics.minTouchTarget,
    paddingHorizontal: spacing.space4,
  },
  recoveryInput: {
    borderWidth: 1,
    borderRadius: radii.control,
    paddingHorizontal: spacing.space4,
    paddingVertical: spacing.space3,
    minHeight: metrics.secondaryButtonHeight,
    letterSpacing: 2,
    textAlign: 'center',
  },
});
