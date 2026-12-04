import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../context/ThemeContext';
import { metrics, radii, spacing } from '../theme/spacing';
import { typography } from '../theme/typography';

interface PinKeypadProps {
  pinLength?: number;
  onComplete: (pin: string) => void;
  onBiometricPress?: () => void;
  showBiometric?: boolean;
  errorMessage?: string;
  resetKey?: string | number;
  testID?: string;
}

export function PinKeypad({
  pinLength = 4,
  onComplete,
  onBiometricPress,
  showBiometric = false,
  errorMessage,
  resetKey,
  testID = 'pin-keypad',
}: PinKeypadProps) {
  const { colors } = useAppTheme();
  const [digits, setDigits] = useState<string>('');

  React.useEffect(() => {
    if (errorMessage) {
      setDigits('');
    }
  }, [errorMessage]);

  React.useEffect(() => {
    setDigits('');
  }, [resetKey]);

  const handlePressNumber = (num: string) => {
    if (digits.length >= pinLength) {
      setDigits(num);
      return;
    }

    const next = digits + num;
    setDigits(next);
    if (next.length === pinLength) {
      onComplete(next);
    }
  };

  const handleBackspace = () => {
    if (digits.length > 0) {
      setDigits(digits.slice(0, -1));
    }
  };

  const handleClear = () => {
    setDigits('');
  };

  return (
    <View testID={testID} style={styles.container}>
      <View style={styles.dotsRow}>
        {Array.from({ length: pinLength }).map((_, idx) => {
          const filled = idx < digits.length;
          return (
            <View
              key={idx}
              testID={`${testID}-dot-${idx}`}
              style={[
                styles.dot,
                {
                  backgroundColor: filled
                    ? colors.primary
                    : 'transparent',
                  borderColor: errorMessage
                    ? colors.dangerText
                    : filled
                    ? colors.accent
                    : colors.control,
                },
              ]}
            />
          );
        })}
      </View>

      {errorMessage ? (
        <Text
          testID={`${testID}-error`}
          style={[typography.meta, styles.errorText, { color: colors.dangerText }]}
        >
          {errorMessage}
        </Text>
      ) : null}

      <View style={styles.keypadGrid}>
        {[
          ['1', '2', '3'],
          ['4', '5', '6'],
          ['7', '8', '9'],
        ].map((row, rowIdx) => (
          <View key={rowIdx} style={styles.keyRow}>
            {row.map((num) => (
              <Pressable
                key={num}
                accessibilityRole="button"
                testID={`pin-key-${num}`}
                onPress={() => handlePressNumber(num)}
                style={({ pressed }) => [
                  styles.keyBtn,
                  {
                    backgroundColor: pressed ? colors.raised : colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text style={[typography.kpiLead, { color: colors.text }]}>
                  {num}
                </Text>
              </Pressable>
            ))}
          </View>
        ))}

        <View style={styles.keyRow}>
          {showBiometric ? (
            <Pressable
              accessibilityRole="button"
              testID="pin-biometric-btn"
              onPress={onBiometricPress}
              style={({ pressed }) => [
                styles.keyBtn,
                {
                  backgroundColor: pressed ? colors.raised : colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Feather name="shield" size={24} color={colors.accent} />
            </Pressable>
          ) : (
            <Pressable
              accessibilityRole="button"
              testID="pin-clear-btn"
              onPress={handleClear}
              style={({ pressed }) => [
                styles.keyBtn,
                {
                  backgroundColor: pressed ? colors.raised : colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[typography.smallMedium, { color: colors.muted }]}>
                C
              </Text>
            </Pressable>
          )}

          <Pressable
            accessibilityRole="button"
            testID="pin-key-0"
            onPress={() => handlePressNumber('0')}
            style={({ pressed }) => [
              styles.keyBtn,
              {
                backgroundColor: pressed ? colors.raised : colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[typography.kpiLead, { color: colors.text }]}>
              0
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            testID="pin-backspace-btn"
            onPress={handleBackspace}
            style={({ pressed }) => [
              styles.keyBtn,
              {
                backgroundColor: pressed ? colors.raised : colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Feather name="delete" size={22} color={colors.text} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: spacing.space4,
    paddingVertical: spacing.space4,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: spacing.space4,
    marginVertical: spacing.space2,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: radii.pill,
    borderWidth: 2,
  },
  errorText: {
    textAlign: 'center',
  },
  keypadGrid: {
    gap: spacing.space3,
  },
  keyRow: {
    flexDirection: 'row',
    gap: spacing.space4,
  },
  keyBtn: {
    width: metrics.pinKeySize,
    height: metrics.pinKeySize,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
