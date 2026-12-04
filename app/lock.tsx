import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useAppLock } from '../src/context/LockContext';
import { useAppTheme } from '../src/context/ThemeContext';
import { PinKeypad } from '../src/components/PinKeypad';
import { radii, spacing } from '../src/theme/spacing';
import { typography } from '../src/theme/typography';

export default function LockScreen() {
  const { colors } = useAppTheme();
  const { isBiometricEnabled, unlockWithPin, unlockWithBiometric } = useAppLock();
  const [errorMessage, setErrorMessage] = useState<string>('');

  const handleCompletePin = async (enteredPin: string) => {
    setErrorMessage('');
    const success = await unlockWithPin(enteredPin);
    if (!success) {
      setErrorMessage('PIN salah. Silakan coba lagi.');
    }
  };

  const handleBiometric = async () => {
    setErrorMessage('');
    const success = await unlockWithBiometric();
    if (!success) {
      setErrorMessage('Verifikasi biometrik tidak berhasil.');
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
          Masukkan PIN untuk melanjutkan
        </Text>
      </View>

      <PinKeypad
        testID="app-lock-keypad"
        pinLength={4}
        onComplete={handleCompletePin}
        showBiometric={isBiometricEnabled}
        onBiometricPress={handleBiometric}
        errorMessage={errorMessage}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.space5,
    gap: spacing.space4,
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
});
