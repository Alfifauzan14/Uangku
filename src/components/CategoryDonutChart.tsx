import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { useAppTheme } from '../context/ThemeContext';
import { radii, spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import { formatRupiah } from '../utils/currency';
import type { CategoryBreakdownItem } from '../types/models';

export interface CategoryDonutChartProps {
  items: CategoryBreakdownItem[];
  totalExpense: number;
}

export function CategoryDonutChart({
  items,
  totalExpense,
}: CategoryDonutChartProps) {
  const { colors, categoryHues } = useAppTheme();
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(
    null
  );

  const selectedItem =
    selectedCategoryId !== null
      ? items.find((item) => item.category_id === selectedCategoryId) ?? null
      : null;

  const toggleCategory = (categoryId: number) => {
    setSelectedCategoryId((prev) => (prev === categoryId ? null : categoryId));
  };

  const size = 180;
  const baseStrokeWidth = 22;
  const selectedStrokeWidth = 28;
  const center = size / 2;
  const radius = (size - selectedStrokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativeFraction = 0;

  return (
    <View
      testID="category-donut-chart"
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <View style={styles.headerRow}>
        <View style={styles.headerTitleCol}>
          <Text style={[typography.section, { color: colors.text }]}>
            Pengeluaran kategori
          </Text>
          <Text style={[typography.small, { color: colors.muted }]}>
            {selectedItem
              ? 'Ketuk lagi untuk kembali ke total'
              : 'Alokasi pengeluaran bulan ini'}
          </Text>
        </View>
        {selectedItem ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Reset pilihan kategori"
            testID="donut-reset-selection"
            onPress={() => setSelectedCategoryId(null)}
            style={({ pressed }) => [
              styles.countPill,
              styles.resetPill,
              {
                backgroundColor: pressed ? colors.active : colors.raised,
                borderColor: colors.control,
              },
            ]}
          >
            <Text style={[typography.meta, { color: colors.text }]}>
              Semua
            </Text>
          </Pressable>
        ) : items.length > 0 ? (
          <View
            style={[
              styles.countPill,
              { backgroundColor: colors.raised, borderColor: colors.border },
            ]}
          >
            <Text style={[typography.meta, { color: colors.muted }]}>
              {items.length} kategori
            </Text>
          </View>
        ) : null}
      </View>

      {items.length === 0 || totalExpense <= 0 ? (
        <View style={styles.emptyBox}>
          <Text style={[typography.small, { color: colors.muted }]}>
            Belum ada pengeluaran pada bulan ini.
          </Text>
        </View>
      ) : (
        <View style={styles.contentWrap}>
          <View style={styles.chartContainer}>
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
              <G transform={`rotate(-90 ${center} ${center})`}>
                <Circle
                  cx={center}
                  cy={center}
                  r={radius}
                  stroke={colors.rule}
                  strokeWidth={baseStrokeWidth}
                  fill="transparent"
                />
                {items.map((item) => {
                  const fraction =
                    totalExpense > 0 ? item.total_amount / totalExpense : 0;
                  const strokeDasharray = `${
                    fraction * circumference
                  } ${circumference}`;
                  const strokeDashoffset = -cumulativeFraction * circumference;
                  cumulativeFraction += fraction;
                  const hue = categoryHues[item.color_key] ?? categoryHues.cobalt;
                  const isSelected =
                    selectedItem?.category_id === item.category_id;
                  const sliceOpacity = selectedItem
                    ? isSelected
                      ? 1
                      : 0.35
                    : 1;

                  return (
                    <Circle
                      key={item.category_id}
                      testID={`donut-slice-${item.category_id}`}
                      cx={center}
                      cy={center}
                      r={radius}
                      stroke={hue.chart}
                      strokeOpacity={sliceOpacity}
                      strokeWidth={
                        isSelected ? selectedStrokeWidth : baseStrokeWidth
                      }
                      strokeDasharray={strokeDasharray}
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="butt"
                      fill="transparent"
                      {...(Platform.OS !== 'web'
                        ? { onPress: () => toggleCategory(item.category_id) }
                        : {})}
                    />
                  );
                })}
              </G>
            </Svg>
            <Pressable
              accessibilityRole={selectedItem ? 'button' : undefined}
              accessibilityLabel={
                selectedItem
                  ? `${selectedItem.category_name}: ${formatRupiah(
                      selectedItem.total_amount
                    )}, ${selectedItem.percentage} persen. Ketuk untuk reset.`
                  : `Total keluar ${formatRupiah(totalExpense)}`
              }
              disabled={!selectedItem}
              onPress={() => setSelectedCategoryId(null)}
              style={styles.centerLabel}
            >
              <Text
                numberOfLines={1}
                style={[typography.meta, { color: colors.muted }]}
              >
                {selectedItem ? selectedItem.category_name : 'Total keluar'}
              </Text>
              <Text
                testID="donut-center-amount"
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[typography.amountRow, { color: colors.text }]}
              >
                {formatRupiah(
                  selectedItem ? selectedItem.total_amount : totalExpense
                )}
              </Text>
              <Text
                testID="donut-center-sub"
                style={[
                  typography.metaTabular,
                  { color: selectedItem ? colors.accent : colors.muted },
                ]}
              >
                {selectedItem
                  ? `${selectedItem.percentage}%`
                  : `${items.length} kategori`}
              </Text>
            </Pressable>
          </View>

          <View style={styles.legendGrid}>
            {items.map((item) => {
              const hue = categoryHues[item.color_key] ?? categoryHues.cobalt;
              const isSelected =
                selectedItem?.category_id === item.category_id;

              return (
                <Pressable
                  key={item.category_id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  testID={`donut-legend-${item.category_id}`}
                  onPress={() => toggleCategory(item.category_id)}
                  style={({ pressed }) => [
                    styles.legendTile,
                    {
                      backgroundColor: isSelected
                        ? colors.active
                        : pressed
                        ? colors.active
                        : colors.raised,
                      borderColor: isSelected ? colors.accent : colors.border,
                      borderWidth: isSelected ? 1.5 : 1,
                      opacity: selectedItem && !isSelected ? 0.6 : 1,
                    },
                  ]}
                >
                  <View style={styles.legendTileTop}>
                    <View
                      style={[
                        styles.colorDot,
                        { backgroundColor: hue.chart },
                      ]}
                    />
                    <Text
                      numberOfLines={1}
                      style={[
                        typography.smallMedium,
                        styles.legendName,
                        { color: colors.text },
                      ]}
                    >
                      {item.category_name}
                    </Text>
                  </View>

                  <View style={styles.legendTileBottom}>
                    <Text
                      style={[typography.metaTabular, { color: colors.muted }]}
                    >
                      {item.percentage}%
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        typography.metaTabular,
                        styles.legendAmount,
                        { color: colors.text },
                      ]}
                    >
                      {formatRupiah(item.total_amount)}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.space5,
    gap: spacing.space4,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.space2,
  },
  headerTitleCol: {
    flex: 1,
    gap: 2,
  },
  countPill: {
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.space3,
    paddingVertical: spacing.space1,
    minHeight: 32,
    justifyContent: 'center',
  },
  resetPill: {
    minHeight: 44,
  },
  emptyBox: {
    paddingVertical: spacing.space4,
    alignItems: 'center',
  },
  contentWrap: {
    gap: spacing.space4,
  },
  chartContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 180,
  },
  centerLabel: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: 110,
    gap: 2,
  },
  legendGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.space2,
  },
  legendTile: {
    flexBasis: '47%',
    flexGrow: 1,
    minWidth: 140,
    minHeight: 52,
    gap: 6,
    borderRadius: radii.control,
    paddingHorizontal: spacing.space3,
    paddingVertical: spacing.space2,
    justifyContent: 'center',
  },
  legendTileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.space2,
  },
  colorDot: {
    width: 10,
    height: 10,
    borderRadius: radii.pill,
    flexShrink: 0,
  },
  legendName: {
    flex: 1,
  },
  legendTileBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.space2,
  },
  legendAmount: {
    textAlign: 'right',
    fontWeight: '600',
    flexShrink: 0,
  },
});
