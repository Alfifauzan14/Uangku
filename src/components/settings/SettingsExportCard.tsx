import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../../context/ThemeContext';
import { MonthSelectorBar } from '../MonthSelectorBar';
import { metrics, radii, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

interface SettingsExportCardProps {
  exportMonth: string;
  exporting: boolean;
  onChangeMonth: (monthYear: string) => void;
  onExportCsv: () => void;
  onExportPdf: () => void;
}

export function SettingsExportCard({
  exportMonth,
  exporting,
  onChangeMonth,
  onExportCsv,
  onExportPdf,
}: SettingsExportCardProps) {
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
        onChangeMonthYear={onChangeMonth}
      />

      <View style={styles.exportButtonsRow}>
        <Pressable
          accessibilityRole="button"
          testID="export-csv-btn"
          disabled={exporting}
          onPress={onExportCsv}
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
          <Text style={[typography.smallMedium, { color: colors.text }]}>
            Ekspor CSV
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          testID="export-pdf-btn"
          disabled={exporting}
          onPress={onExportPdf}
          style={({ pressed }) => [
            styles.exportBtn,
            {
              backgroundColor: colors.primary,
              borderColor: colors.primary,
              opacity: pressed || exporting ? 0.88 : 1,
            },
          ]}
        >
          <Feather name="printer" size={18} color={colors.primaryText} />
          <Text style={[typography.smallMedium, { color: colors.primaryText }]}>
            Cetak / PDF
          </Text>
        </Pressable>
      </View>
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
});
