import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../context/ThemeContext';
import { metrics, radii, spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import { formatRupiah } from '../utils/currency';
import { formatShortDateId } from '../utils/date';
import type { TransactionWithCategory } from '../types/models';

interface TransactionRowItemProps {
  transaction: TransactionWithCategory;
  onPress?: (transaction: TransactionWithCategory) => void;
  showDivider?: boolean;
}

export const TransactionRowItem = React.memo(function TransactionRowItem({
  transaction,
  onPress,
  showDivider = false,
}: TransactionRowItemProps) {
  const { colors, categoryHues } = useAppTheme();
  const hue = categoryHues[transaction.category_color_key] ?? categoryHues.cobalt;
  const isIncome = transaction.type === 'income';
  const amountColor = isIncome ? colors.positiveText : colors.dangerText;

  const subtitleText = transaction.note.trim()
    ? `${transaction.note.trim()} · ${formatShortDateId(transaction.transaction_date)}`
    : formatShortDateId(transaction.transaction_date);

  return (
    <Pressable
      accessibilityRole="button"
      testID={`transaction-row-${transaction.id}`}
      onPress={() => onPress?.(transaction)}
      style={({ pressed }) => [
        styles.row,
        showDivider && {
          borderBottomWidth: 1,
          borderBottomColor: colors.rule,
        },
        pressed && { backgroundColor: colors.raised },
      ]}
    >
      <View style={[styles.tile, { backgroundColor: hue.bg }]}>
        <Feather
          name={(transaction.category_icon_name as keyof typeof Feather.glyphMap) || 'tag'}
          size={20}
          color={hue.ink}
        />
      </View>

      <View style={styles.infoCol}>
        <Text
          numberOfLines={1}
          style={[typography.bodyMedium, { color: colors.text }]}
        >
          {transaction.category_name}
        </Text>
        <Text
          numberOfLines={1}
          style={[typography.small, { color: colors.muted }]}
        >
          {subtitleText}
        </Text>
      </View>

      <View style={styles.amountCol}>
        <Text
          testID={`transaction-amount-${transaction.id}`}
          style={[
            typography.amountRow,
            styles.amountText,
            { color: amountColor },
          ]}
        >
          {formatRupiah(transaction.amount, {
            type: transaction.type,
            showPlusForIncome: true,
            showMinusForExpense: true,
          })}
        </Text>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: metrics.rowHeight,
    paddingVertical: spacing.space3,
    paddingHorizontal: spacing.space4,
    gap: spacing.space3,
  },
  tile: {
    width: metrics.categoryTileSize,
    height: metrics.categoryTileSize,
    borderRadius: radii.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCol: {
    flex: 1,
    gap: spacing.space1,
  },
  amountCol: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  amountText: {
    textAlign: 'right',
  },
});
