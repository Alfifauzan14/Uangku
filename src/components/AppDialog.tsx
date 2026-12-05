import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../context/ThemeContext';
import { metrics, radii, spacing } from '../theme/spacing';
import { fontFamilies, typography } from '../theme/typography';

type DialogTone = 'default' | 'danger' | 'success' | 'warning';

export interface AppDialogProps {
  visible: boolean;
  testID: string;
  title?: string;
  message?: string;
  icon?: keyof typeof Feather.glyphMap;
  tone?: DialogTone;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmTestID?: string;
  cancelTestID?: string;
  onConfirm: () => void;
  onCancel?: () => void;
  showCancel?: boolean;
  confirmLoading?: boolean;
  children?: React.ReactNode;
}

export function AppDialog({
  visible,
  testID,
  title,
  message,
  icon,
  tone = 'default',
  confirmLabel = 'Mengerti',
  cancelLabel = 'Batal',
  confirmTestID,
  cancelTestID,
  onConfirm,
  onCancel,
  showCancel = false,
  confirmLoading = false,
  children,
}: AppDialogProps) {
  const { colors } = useAppTheme();

  const toneStyle =
    tone === 'danger'
      ? {
          iconBg: colors.dangerPillBg,
          iconInk: colors.dangerPillInk,
          confirmBg: '#B91C1C',
          confirmText: '#FFFFFF',
        }
      : tone === 'success'
      ? {
          iconBg: colors.positivePillBg,
          iconInk: colors.positivePillInk,
          confirmBg: colors.primary,
          confirmText: colors.primaryText,
        }
      : tone === 'warning'
      ? {
          iconBg: colors.warningPillBg,
          iconInk: colors.warningPillInk,
          confirmBg: colors.primary,
          confirmText: colors.primaryText,
        }
      : {
          iconBg: colors.raised,
          iconInk: colors.accent,
          confirmBg: colors.primary,
          confirmText: colors.primaryText,
        };

  const handleCancel = () => {
    if (onCancel) onCancel();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleCancel}
    >
      <View style={styles.overlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tutup dialog"
          style={StyleSheet.absoluteFill}
          onPress={handleCancel}
        />
        <View
          testID={testID}
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {icon ? (
            <View style={[styles.iconCircle, { backgroundColor: toneStyle.iconBg }]}>
              <Feather name={icon} size={22} color={toneStyle.iconInk} />
            </View>
          ) : null}

          {title ? (
            <Text
              style={[
                typography.section,
                styles.centerText,
                { color: colors.text },
              ]}
            >
              {title}
            </Text>
          ) : null}

          {message ? (
            <Text
              style={[
                typography.small,
                styles.centerText,
                { color: colors.muted },
              ]}
            >
              {message}
            </Text>
          ) : null}

          {children}

          <View style={styles.actionRow}>
            {showCancel ? (
              <Pressable
                accessibilityRole="button"
                testID={cancelTestID}
                disabled={confirmLoading}
                onPress={handleCancel}
                style={[
                  styles.secondaryBtn,
                  { borderColor: colors.control },
                ]}
              >
                <Text style={[typography.smallMedium, { color: colors.text }]}>
                  {cancelLabel}
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              accessibilityRole="button"
              testID={confirmTestID}
              disabled={confirmLoading}
              onPress={onConfirm}
              style={[
                styles.primaryBtn,
                {
                  backgroundColor: toneStyle.confirmBg,
                  opacity: confirmLoading ? 0.7 : 1,
                },
              ]}
            >
              <Text
                style={[
                  typography.smallMedium,
                  styles.confirmText,
                  { color: toneStyle.confirmText },
                ]}
              >
                {confirmLoading ? 'Memproses...' : confirmLabel}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(12, 14, 13, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.space4,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.space5,
    gap: spacing.space3,
    alignItems: 'stretch',
    elevation: 8,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  centerText: {
    textAlign: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.space2,
    marginTop: spacing.space1,
  },
  secondaryBtn: {
    flex: 1,
    minHeight: metrics.secondaryButtonHeight,
    borderRadius: radii.button,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.space3,
  },
  primaryBtn: {
    flex: 1,
    minHeight: metrics.secondaryButtonHeight,
    borderRadius: radii.button,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.space3,
  },
  confirmText: {
    fontFamily: fontFamilies.semiBold,
  },
});
