import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../context/ThemeContext';
import { radii, spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import {
  MAX_CURRENCY_DIGITS,
  formatRupiah,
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
  quickAmounts?: number[];
  testID?: string;
}

const MAX_CURRENCY_VALUE = Number('9'.repeat(MAX_CURRENCY_DIGITS));

function formatQuickAmountLabel(amount: number): string {
  if (amount >= 1_000_000 && amount % 1_000_000 === 0) {
    return `+${amount / 1_000_000}jt`;
  }
  if (amount >= 1_000 && amount % 1_000 === 0) {
    return `+${amount / 1_000}rb`;
  }
  return `+${formatRupiah(amount)}`;
}

export function NumericCurrencyInput({
  value,
  onChangeValue,
  label = 'Nominal (Rupiah)',
  placeholder = '0',
  errorMessage,
  autoFocus = false,
  quickAmounts,
  testID = 'currency-input',
}: NumericCurrencyInputProps) {
  const { colors } = useAppTheme();
  const [isFocused, setIsFocused] = useState(false);
  const displayValue = value > 0 ? formatRupiahInputDisplay(String(value)) : '';

  const handleChangeText = (raw: string) => {
    const numeric = parseRupiahInputToNumber(raw);
    onChangeValue(numeric);
  };

  const handleQuickAdd = (delta: number) => {
    const base = Number.isFinite(value) && value > 0 ? Math.round(value) : 0;
    const next = Math.min(MAX_CURRENCY_VALUE, base + delta);
    onChangeValue(next);
  };

  const dynamicFontSize =
    displayValue.length > 12 ? 22 : displayValue.length > 9 ? 26 : 32;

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

      {quickAmounts && quickAmounts.length > 0 ? (
        <View style={styles.quickRow}>
          {quickAmounts.map((amount) => (
            <Pressable
              key={amount}
              accessibilityRole="button"
              accessibilityLabel={`Tambah ${formatRupiah(amount)}`}
              testID={`${testID}-quick-${amount}`}
              onPress={() => handleQuickAdd(amount)}
              style={({ pressed }) => [
                styles.quickChip,
                {
                  backgroundColor: pressed ? colors.active : colors.raised,
                  borderColor: colors.control,
                },
              ]}
            >
              <Text style={[typography.metaTabular, { color: colors.text }]}>
                {formatQuickAmountLabel(amount)}
              </Text>
            </Pressable>
          ))}
        </View>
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
    paddingHorizontal: spacing.space5,
    paddingVertical: spacing.space4,
    gap: spacing.space2,
  },
  input: {
    flex: 1,
    paddingVertical: 0,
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
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.space2,
  },
  quickChip: {
    minHeight: 44,
    paddingHorizontal: spacing.space3,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
