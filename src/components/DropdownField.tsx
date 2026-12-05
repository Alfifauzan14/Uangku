import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../context/ThemeContext';
import { metrics, radii, spacing } from '../theme/spacing';
import { fontFamilies, typography } from '../theme/typography';

export interface DropdownOption {
  key: string;
  label: string;
  testID?: string;
  leading?: React.ReactNode;
  icon?: keyof typeof Feather.glyphMap;
  disabled?: boolean;
}

export interface DropdownFieldProps {
  testID: string;
  valueLabel: string;
  options: DropdownOption[];
  onSelect: (key: string) => void;
  selectedKey?: string;
  label?: string;
  placeholder?: string;
  modalTitle?: string;
  disabled?: boolean;
  columns?: number;
  triggerLeading?: React.ReactNode;
  /** Maximum height of the inline option panel before it scrolls. */
  maxPanelHeight?: number;
  /** Expand the trigger to full row width while the panel is open. */
  expandWhenOpen?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Dropdown yang membuka panel opsi secara inline di dalam halaman
 * (bukan pop-up/modal), sehingga daftar opsi selalu berada di alur dokumen.
 */
export function DropdownField({
  testID,
  valueLabel,
  options,
  onSelect,
  selectedKey,
  label,
  placeholder = 'Pilih',
  modalTitle,
  disabled = false,
  columns = 1,
  triggerLeading,
  maxPanelHeight = 260,
  expandWhenOpen = false,
  style,
}: DropdownFieldProps) {
  const { colors } = useAppTheme();
  const [open, setOpen] = useState(false);

  const isGrid = columns > 1;

  const close = () => setOpen(false);

  const handleSelect = (key: string) => {
    onSelect(key);
    close();
  };

  const rows: DropdownOption[][] = [];
  for (let index = 0; index < options.length; index += columns) {
    rows.push(options.slice(index, index + columns));
  }

  return (
    <View
      style={[
        styles.wrapper,
        style,
        expandWhenOpen && open ? styles.wrapperExpanded : null,
      ]}
    >
      {label ? (
        <Text style={[typography.smallMedium, styles.fieldLabel, { color: colors.text }]}>
          {label}
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={modalTitle ? `${modalTitle}: ${valueLabel}` : valueLabel}
        accessibilityState={{ expanded: open, disabled }}
        testID={testID}
        disabled={disabled}
        onPress={() => setOpen((prev) => !prev)}
        style={({ pressed }) => [
          styles.trigger,
          {
            backgroundColor: pressed ? colors.raised : colors.surface,
            borderColor: open ? colors.accent : colors.control,
            opacity: disabled ? 0.6 : 1,
          },
        ]}
      >
        {triggerLeading ? (
          <View style={styles.leadingWrap}>{triggerLeading}</View>
        ) : null}
        <Text
          numberOfLines={1}
          ellipsizeMode="tail"
          style={[
            typography.bodyMedium,
            styles.value,
            { color: valueLabel ? colors.text : colors.faint },
          ]}
        >
          {valueLabel || placeholder}
        </Text>
        <Feather
          name={open ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={open ? colors.accent : colors.muted}
          style={styles.chevron}
        />
      </Pressable>

      {open ? (
        <View
          testID={`${testID}-panel`}
          style={[
            styles.panel,
            {
              backgroundColor: colors.ground,
              borderColor: colors.border,
            },
          ]}
        >
          <ScrollView
            style={{ maxHeight: maxPanelHeight }}
            contentContainerStyle={
              isGrid ? styles.optionGridContent : styles.optionListContent
            }
            nestedScrollEnabled
            showsVerticalScrollIndicator={false}
          >
            {options.length === 0 ? (
              <Text
                style={[
                  typography.small,
                  styles.emptyText,
                  { color: colors.muted },
                ]}
              >
                Belum ada pilihan tersedia.
              </Text>
            ) : isGrid
              ? rows.map((row, rowIndex) => (
                  <View key={`row-${rowIndex}`} style={styles.optionGridRow}>
                    {row.map((option) => {
                      const isSelected = option.key === selectedKey;
                      return (
                        <Pressable
                          key={option.key}
                          accessibilityRole="button"
                          accessibilityLabel={option.label}
                          accessibilityState={{ selected: isSelected }}
                          testID={option.testID}
                          disabled={option.disabled}
                          onPress={() => handleSelect(option.key)}
                          style={({ pressed }) => [
                            styles.gridOption,
                            {
                              backgroundColor: isSelected
                                ? colors.accentSoft
                                : pressed
                                ? colors.raised
                                : colors.surface,
                              borderColor: isSelected
                                ? colors.accent
                                : colors.border,
                              borderWidth: isSelected ? 2 : 1,
                              opacity: option.disabled ? 0.5 : 1,
                            },
                          ]}
                        >
                          {option.leading ??
                            (option.icon ? (
                              <Feather
                                name={option.icon}
                                size={20}
                                color={
                                  isSelected ? colors.accentInk : colors.text
                                }
                              />
                            ) : null)}
                          {isSelected ? (
                            <View
                              pointerEvents="none"
                              style={[
                                styles.gridCheck,
                                { backgroundColor: colors.accent },
                              ]}
                            >
                              <Feather
                                name="check"
                                size={11}
                                color={colors.primaryText}
                              />
                            </View>
                          ) : null}
                        </Pressable>
                      );
                    })}
                    {row.length < columns
                      ? Array.from({ length: columns - row.length }).map(
                          (_, fillerIndex) => (
                            <View
                              key={`filler-${fillerIndex}`}
                              style={styles.gridFiller}
                            />
                          )
                        )
                      : null}
                  </View>
                ))
              : options.map((option) => {
                  const isSelected = option.key === selectedKey;
                  return (
                    <Pressable
                      key={option.key}
                      accessibilityRole="button"
                      accessibilityLabel={option.label}
                      accessibilityState={{ selected: isSelected }}
                      testID={option.testID}
                      disabled={option.disabled}
                      onPress={() => handleSelect(option.key)}
                      style={({ pressed }) => [
                        styles.optionRow,
                        {
                          backgroundColor: isSelected
                            ? colors.accentSoft
                            : pressed
                            ? colors.raised
                            : colors.surface,
                          borderColor: isSelected
                            ? colors.accent
                            : colors.border,
                          opacity: option.disabled ? 0.5 : 1,
                        },
                      ]}
                    >
                      {option.leading ? (
                        <View style={styles.leadingWrap}>{option.leading}</View>
                      ) : null}
                      <Text
                        numberOfLines={2}
                        ellipsizeMode="tail"
                        style={[
                          typography.bodyMedium,
                          styles.optionLabel,
                          {
                            color: isSelected ? colors.accentInk : colors.text,
                            fontFamily: isSelected
                              ? fontFamilies.semiBold
                              : fontFamilies.medium,
                          },
                        ]}
                      >
                        {option.label}
                      </Text>
                      {isSelected ? (
                        <Feather
                          name="check"
                          size={18}
                          color={colors.accent}
                          style={styles.chevron}
                        />
                      ) : null}
                    </Pressable>
                  );
                })}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    maxWidth: '100%',
    minWidth: 0,
    gap: spacing.space2,
  },
  wrapperExpanded: {
    width: '100%',
    maxWidth: '100%',
    flexBasis: '100%',
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
  },
  fieldLabel: {
    flexShrink: 1,
  },
  trigger: {
    width: '100%',
    minWidth: 0,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.space3,
    minHeight: metrics.minTouchTarget,
    borderWidth: 1,
    borderRadius: radii.control,
    paddingHorizontal: spacing.space4,
    paddingVertical: spacing.space2,
  },
  leadingWrap: {
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: {
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
  },
  chevron: {
    flexShrink: 0,
  },
  panel: {
    width: '100%',
    maxWidth: '100%',
    minWidth: 0,
    overflow: 'hidden',
    borderWidth: 1,
    borderRadius: radii.control,
    padding: spacing.space2,
  },
  emptyText: {
    textAlign: 'center',
    paddingVertical: spacing.space3,
    paddingHorizontal: spacing.space2,
  },
  optionListContent: {
    gap: spacing.space2,
  },
  optionGridContent: {
    gap: spacing.space2,
  },
  optionGridRow: {
    width: '100%',
    minWidth: 0,
    flexDirection: 'row',
    gap: spacing.space2,
  },
  gridOption: {
    flex: 1,
    minWidth: 0,
    height: 52,
    overflow: 'hidden',
    borderRadius: radii.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridFiller: {
    flex: 1,
    minWidth: 0,
  },
  gridCheck: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 18,
    height: 18,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionRow: {
    width: '100%',
    minWidth: 0,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.space3,
    minHeight: metrics.minTouchTarget,
    borderWidth: 1,
    borderRadius: radii.control,
    paddingHorizontal: spacing.space3,
    paddingVertical: spacing.space2,
  },
  optionLabel: {
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
  },
});
