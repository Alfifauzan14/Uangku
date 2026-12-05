import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../context/ThemeContext';
import { radii, spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import {
  formatRupiahInputDisplay,
  parseRupiahInputToNumber,
} from '../utils/currency';

export interface NumericCurrencyInputProps {
  value: number;
  onChangeValue: (nextAmount: number) => void;
  label?: string;
  placeholder?: string;
  errorMessage?: string;
  autoFocus?: boolean;
  testID?: string;
}

export function NumericCurrencyInput({
  value,
  onChangeValue,
  label = 'Nominal (Rupiah)',
  placeholder = '0',
  errorMessage,
  autoFocus = false,
  testID = 'currency-input',
}: NumericCurrencyInputProps) {
  const { colors } = useAppTheme();
  const [isFocused, setIsFocused] = useState(false);
  const displayValue = value > 0 ? formatRupiahInputDisplay(String(value)) : '';

  const handleChangeText = (raw: string) => {
    const numeric = parseRupiahInputToNumber(raw);
    onChangeValue(numeric);
  };

  const dynamicFontSize =
    displayValue.length > 12 ? 18 : displayValue.length > 9 ? 22 : 32;

  const borderColor = errorMessage
    ? colors.dangerText
    : isFocused
    ? colors.accent
    : colors.control;

  return (
    <View style={styles.wrapper}>
      {label ? (
        <Text style={[typography.smallMedium, { color: colors.text }]}>
          {label}
        </Text>
      ) : null}

      <View
        style={[
          styles.inputBox,
          {
            backgroundColor: colors.surface,
            borderColor,
            borderWidth: isFocused || errorMessage ? 1.5 : 1,
          },
        ]}
      >
        <Text style={[typography.kpiSub, { color: colors.muted }]}>Rp</Text>
        <TextInput
          testID={testID}
          value={displayValue}
          onChangeText={handleChangeText}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder={placeholder}
          placeholderTextColor={colors.faint}
          keyboardType="numeric"
          maxLength={16}
          numberOfLines={1}
          autoFocus={autoFocus}
          style={[
            typography.kpiLead,
            styles.input,
            {
              color: colors.text,
              fontSize: dynamicFontSize,
              lineHeight: dynamicFontSize + 6,
            },
          ]}
        />
        {value > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Reset nominal"
            testID={`${testID}-clear`}
            hitSlop={6}
            onPress={() => onChangeValue(0)}
            style={({ pressed }) => [
              styles.clearBtn,
              {
                backgroundColor: pressed ? colors.active : colors.raised,
                borderColor: colors.border,
              },
            ]}
          >
            <Feather name="x" size={16} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>

      {errorMessage ? (
        <Text
          testID={`${testID}-error`}
          style={[typography.meta, { color: colors.dangerText }]}
        >
          {errorMessage}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.space2,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.cardSubtle,
    paddingHorizontal: spacing.space4,
    paddingVertical: spacing.space4,
    gap: spacing.space2,
    overflow: 'hidden',
  },
  input: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 0,
    // @ts-expect-error react-native-web only style to hide the browser focus ring
    outlineStyle: 'none',
  },
  clearBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
