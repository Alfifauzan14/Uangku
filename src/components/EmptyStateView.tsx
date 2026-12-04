import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../context/ThemeContext';
import { metrics, radii, spacing } from '../theme/spacing';
import { typography } from '../theme/typography';

interface EmptyStateViewProps {
  iconName?: keyof typeof Feather.glyphMap;
  title: string;
  description: string;
  actionLabel?: string;
  onActionPress?: () => void;
  testID?: string;
}

export function EmptyStateView({
  iconName = 'inbox',
  title,
  description,
  actionLabel,
  onActionPress,
  testID = 'empty-state-view',
}: EmptyStateViewProps) {
  const { colors } = useAppTheme();

  return (
    <View
      testID={testID}
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <View
        style={[
          styles.iconCircle,
          { backgroundColor: colors.accentSoft },
        ]}
      >
        <Feather name={iconName} size={22} color={colors.accentInk} />
      </View>

      <Text style={[typography.bodyMedium, styles.centerText, { color: colors.text }]}>
        {title}
      </Text>

      <Text style={[typography.small, styles.centerText, { color: colors.muted }]}>
        {description}
      </Text>

      {actionLabel && onActionPress ? (
        <Pressable
          accessibilityRole="button"
          testID={`${testID}-action-btn`}
          onPress={onActionPress}
          style={({ pressed }) => [
            styles.button,
            {
              backgroundColor: colors.primary,
              opacity: pressed ? 0.88 : 1,
            },
          ]}
        >
          <Text style={[typography.smallMedium, { color: colors.primaryText }]}>
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.space6,
    alignItems: 'center',
    gap: spacing.space2,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.space1,
  },
  centerText: {
    textAlign: 'center',
  },
  button: {
    marginTop: spacing.space2,
    minHeight: metrics.secondaryButtonHeight,
    paddingHorizontal: spacing.space5,
    borderRadius: radii.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
