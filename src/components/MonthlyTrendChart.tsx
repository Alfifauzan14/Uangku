import React, { useEffect, useMemo, useState } from 'react';
import {
  type LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';
import { useAppTheme } from '../context/ThemeContext';
import { radii, spacing } from '../theme/spacing';
import { fontFamilies, typography } from '../theme/typography';
import { formatRupiah } from '../utils/currency';
import { formatMonthYearLabel } from '../utils/date';
import type { MonthlyTrendPoint } from '../types/models';

export interface MonthlyTrendChartProps {
  points: MonthlyTrendPoint[];
  selectedMonthYear?: string;
}

const CHART_HEIGHT = 184;
const TOP_PADDING = 14;
const BOTTOM_LABEL_HEIGHT = 28;
const Y_AXIS_WIDTH = 44;
const RIGHT_PADDING = 8;

function computeNiceYAxis(maxValue: number): {
  axisMax: number;
  ticks: number[];
} {
  if (maxValue <= 0) {
    return { axisMax: 0, ticks: [0] };
  }
  const roughStep = maxValue / 3;
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const residual = roughStep / magnitude;
  const factors = [1, 1.5, 2, 2.5, 5, 10];
  const niceFactor = factors.find((f) => f >= residual) ?? 10;
  const step = niceFactor * magnitude;
  return {
    axisMax: step * 3,
    ticks: [0, step, step * 2, step * 3],
  };
}

function formatCompactYAxis(value: number): string {
  if (value <= 0) {
    return '0';
  }
  if (value >= 1_000_000) {
    const jt = value / 1_000_000;
    const text = Number.isInteger(jt)
      ? String(jt)
      : jt.toFixed(1).replace('.', ',').replace(/,0$/, '');
    return `${text}jt`;
  }
  if (value >= 1_000) {
    const rb = value / 1_000;
    const text = Number.isInteger(rb)
      ? String(rb)
      : rb.toFixed(1).replace('.', ',').replace(/,0$/, '');
    return `${text}rb`;
  }
  return String(Math.round(value));
}

export function MonthlyTrendChart({
  points,
  selectedMonthYear,
}: MonthlyTrendChartProps) {
  const { colors, isDark } = useAppTheme();
  const [chartWidth, setChartWidth] = useState(300);

  const resolveDefaultMonth = (
    list: MonthlyTrendPoint[],
    preferred?: string
  ): string | null => {
    if (list.length === 0) {
      return null;
    }
    if (preferred && list.some((p) => p.month_year === preferred)) {
      return preferred;
    }
    return list[list.length - 1].month_year;
  };

  const [activeMonthYear, setActiveMonthYear] = useState<string | null>(() =>
    resolveDefaultMonth(points, selectedMonthYear)
  );

  useEffect(() => {
    setActiveMonthYear(resolveDefaultMonth(points, selectedMonthYear));
  }, [points, selectedMonthYear]);

  const activePoint = useMemo(() => {
    if (points.length === 0) {
      return null;
    }
    return (
      points.find((p) => p.month_year === activeMonthYear) ??
      points[points.length - 1]
    );
  }, [points, activeMonthYear]);

  const maxValue = useMemo(() => {
    return points.reduce(
      (max, p) => Math.max(max, p.income, p.expense),
      0
    );
  }, [points]);

  const isAllZero = points.length > 0 && maxValue <= 0;
  const { axisMax, ticks } = useMemo(
    () => computeNiceYAxis(maxValue),
    [maxValue]
  );

  const incomeColor = isDark ? colors.primary : '#4A7C10';
  const expenseColor = colors.dangerText;

  const handleLayout = (event: LayoutChangeEvent) => {
    const measured = Math.floor(event.nativeEvent.layout.width);
    if (measured > 0 && measured !== chartWidth) {
      setChartWidth(measured);
    }
  };

  const plotHeight = CHART_HEIGHT - TOP_PADDING - BOTTOM_LABEL_HEIGHT;
  const baselineY = TOP_PADDING + plotHeight;
  const plotWidth = Math.max(120, chartWidth - Y_AXIS_WIDTH - RIGHT_PADDING);
  const slotWidth = points.length > 0 ? plotWidth / points.length : plotWidth;
  const barGap = Math.max(3, Math.min(6, slotWidth * 0.1));
  const barWidth = Math.max(6, Math.min(16, (slotWidth - barGap - 10) / 2));

  return (
    <View
      testID="monthly-trend-chart"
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
            Tren arus kas
          </Text>
          <Text style={[typography.small, { color: colors.muted }]}>
            {activePoint
              ? formatMonthYearLabel(activePoint.month_year)
              : '6 bulan terakhir'}
          </Text>
        </View>

        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View
              style={[styles.legendDot, { backgroundColor: incomeColor }]}
            />
            <Text style={[typography.meta, { color: colors.muted }]}>
              Masuk
            </Text>
          </View>
          <View style={styles.legendItem}>
            <View
              style={[styles.legendDot, { backgroundColor: expenseColor }]}
            />
            <Text style={[typography.meta, { color: colors.muted }]}>
              Keluar
            </Text>
          </View>
        </View>
      </View>

      {points.length === 0 || !activePoint ? (
        <View style={styles.emptyBox}>
          <Text style={[typography.small, { color: colors.muted }]}>
            Belum ada data tren bulanan yang tercatat.
          </Text>
        </View>
      ) : (
        <View style={styles.contentWrap}>
          <View
            testID="monthly-trend-summary-strip"
            style={[
              styles.summaryStrip,
              {
                backgroundColor: colors.raised,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.summaryCol}>
              <Text style={[typography.meta, { color: colors.muted }]}>
                Pemasukan
              </Text>
              <Text
                testID="trend-selected-income"
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[
                  typography.smallMedium,
                  styles.tabularValue,
                  { color: colors.positiveText },
                ]}
              >
                {formatRupiah(activePoint.income)}
              </Text>
            </View>

            <View
              style={[styles.summaryDivider, { backgroundColor: colors.border }]}
            />

            <View style={styles.summaryCol}>
              <Text style={[typography.meta, { color: colors.muted }]}>
                Pengeluaran
              </Text>
              <Text
                testID="trend-selected-expense"
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[
                  typography.smallMedium,
                  styles.tabularValue,
                  { color: colors.dangerText },
                ]}
              >
                {formatRupiah(activePoint.expense)}
              </Text>
            </View>

            <View
              style={[styles.summaryDivider, { backgroundColor: colors.border }]}
            />

            <View style={styles.summaryCol}>
              <Text style={[typography.meta, { color: colors.muted }]}>
                Selisih
              </Text>
              <Text
                testID="trend-selected-net"
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[
                  typography.smallMedium,
                  styles.tabularValue,
                  {
                    color:
                      activePoint.net > 0
                        ? colors.positiveText
                        : activePoint.net < 0
                        ? colors.dangerText
                        : colors.muted,
                  },
                ]}
              >
                {activePoint.net > 0
                  ? `+${formatRupiah(activePoint.net)}`
                  : formatRupiah(activePoint.net)}
              </Text>
            </View>
          </View>

          <View style={styles.chartWrap} onLayout={handleLayout}>
            <Svg
              width={chartWidth}
              height={CHART_HEIGHT}
              viewBox={`0 0 ${chartWidth} ${CHART_HEIGHT}`}
            >
              {isAllZero
                ? [0.33, 0.66, 1].map((ratio, idx) => {
                    const y = baselineY - ratio * plotHeight;
                    return (
                      <Line
                        key={`empty-grid-${idx}`}
                        x1={Y_AXIS_WIDTH}
                        y1={y}
                        x2={chartWidth - RIGHT_PADDING}
                        y2={y}
                        stroke={colors.rule}
                        strokeWidth={1}
                      />
                    );
                  })
                : ticks.slice(1).map((tickVal) => {
                    const y = baselineY - (tickVal / axisMax) * plotHeight;
                    return (
                      <React.Fragment key={`tick-${tickVal}`}>
                        <Line
                          x1={Y_AXIS_WIDTH}
                          y1={y}
                          x2={chartWidth - RIGHT_PADDING}
                          y2={y}
                          stroke={colors.rule}
                          strokeWidth={1}
                        />
                        <SvgText
                          x={Y_AXIS_WIDTH - 6}
                          y={y + 4}
                          fontSize={12}
                          fontFamily={fontFamilies.medium}
                          fill={colors.muted}
                          textAnchor="end"
                        >
                          {formatCompactYAxis(tickVal)}
                        </SvgText>
                      </React.Fragment>
                    );
                  })}

              <Line
                x1={Y_AXIS_WIDTH}
                y1={baselineY}
                x2={chartWidth - RIGHT_PADDING}
                y2={baselineY}
                stroke={colors.border}
                strokeWidth={1}
              />
              <SvgText
                x={Y_AXIS_WIDTH - 6}
                y={baselineY + 4}
                fontSize={12}
                fontFamily={fontFamilies.medium}
                fill={colors.muted}
                textAnchor="end"
              >
                0
              </SvgText>

              {points.map((point, index) => {
                const slotX = Y_AXIS_WIDTH + index * slotWidth;
                const centerX = slotX + slotWidth / 2;
                const isSelected = point.month_year === activePoint.month_year;

                const incomeHeight =
                  axisMax > 0 && point.income > 0
                    ? Math.max(2, (point.income / axisMax) * plotHeight)
                    : 0;
                const expenseHeight =
                  axisMax > 0 && point.expense > 0
                    ? Math.max(2, (point.expense / axisMax) * plotHeight)
                    : 0;

                const pairTotalWidth = barWidth * 2 + barGap;
                const incomeX = centerX - pairTotalWidth / 2;
                const expenseX = incomeX + barWidth + barGap;

                return (
                  <React.Fragment key={point.month_year}>
                    {isSelected ? (
                      <Rect
                        x={slotX + 2}
                        y={TOP_PADDING - 4}
                        width={Math.max(8, slotWidth - 4)}
                        height={plotHeight + 4}
                        rx={8}
                        fill={colors.raised}
                      />
                    ) : null}

                    {incomeHeight > 0 ? (
                      <Rect
                        x={incomeX}
                        y={baselineY - incomeHeight}
                        width={barWidth}
                        height={incomeHeight}
                        rx={2}
                        fill={incomeColor}
                        opacity={isSelected ? 1 : 0.78}
                      />
                    ) : null}

                    {expenseHeight > 0 ? (
                      <Rect
                        x={expenseX}
                        y={baselineY - expenseHeight}
                        width={barWidth}
                        height={expenseHeight}
                        rx={2}
                        fill={expenseColor}
                        opacity={isSelected ? 1 : 0.78}
                      />
                    ) : null}

                    <SvgText
                      x={centerX}
                      y={CHART_HEIGHT - 8}
                      fontSize={12}
                      fontFamily={
                        isSelected
                          ? fontFamilies.semiBold
                          : fontFamilies.medium
                      }
                      fill={isSelected ? colors.text : colors.muted}
                      textAnchor="middle"
                    >
                      {point.label}
                    </SvgText>
                  </React.Fragment>
                );
              })}
            </Svg>

            <View
              pointerEvents="box-none"
              style={[
                styles.touchOverlay,
                { left: Y_AXIS_WIDTH, right: RIGHT_PADDING },
              ]}
            >
              {points.map((point) => {
                const isSelected = point.month_year === activePoint.month_year;
                return (
                  <Pressable
                    key={point.month_year}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    accessibilityLabel={`Pilih ${formatMonthYearLabel(
                      point.month_year
                    )}`}
                    testID={`trend-month-${point.month_year}`}
                    onPress={() => setActiveMonthYear(point.month_year)}
                    style={styles.touchColumn}
                  />
                );
              })}
            </View>
          </View>

          {isAllZero ? (
            <Text style={[typography.meta, { color: colors.muted }]}>
              Belum ada pemasukan atau pengeluaran dalam periode 6 bulan ini.
            </Text>
          ) : null}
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
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.space3,
    paddingTop: 2,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: radii.pill,
  },
  emptyBox: {
    paddingVertical: spacing.space4,
    alignItems: 'center',
  },
  contentWrap: {
    gap: spacing.space3,
  },
  summaryStrip: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderWidth: 1,
    borderRadius: radii.cardSubtle,
    paddingVertical: spacing.space3,
    paddingHorizontal: spacing.space3,
    gap: spacing.space2,
  },
  summaryCol: {
    flex: 1,
    gap: 2,
  },
  summaryDivider: {
    width: 1,
    alignSelf: 'stretch',
  },
  tabularValue: {
    fontFamily: fontFamilies.semiBold,
    fontVariant: ['tabular-nums'],
  },
  chartWrap: {
    position: 'relative',
    width: '100%',
    height: CHART_HEIGHT,
  },
  touchOverlay: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    flexDirection: 'row',
  },
  touchColumn: {
    flex: 1,
    height: '100%',
  },
});
