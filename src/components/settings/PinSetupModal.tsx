import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../../context/ThemeContext';
import { PinKeypad } from '../PinKeypad';
import { radii, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

export type PinModalMode =
  | 'none'
  | 'setup'
  | 'change_old'
  | 'change_new'
  | 'disable';

interface PinSetupModalProps {
  mode: PinModalMode;
  errorMessage: string;
  onClose: () => void;
  onComplete: (pin: string) => void;
}

export function PinSetupModal({
  mode,
  errorMessage,
  onClose,
  onComplete,
}: PinSetupModalProps) {
  const { colors } = useAppTheme();

  return (
    <Modal
      visible={mode !== 'none'}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <Pressable style={styles.modalBackdrop} onPress={onClose} />
        <View
          style={[
            styles.modalCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.modalHeader}>
            <Text style={[typography.section, { color: colors.text }]}>
              {mode === 'setup'
                ? 'Atur PIN 6 Digit Baru'
                : mode === 'change_old'
                  ? 'Masukkan PIN Lama (6 Digit)'
                  : mode === 'change_new'
                    ? 'Masukkan PIN Baru (6 Digit)'
                    : 'Konfirmasi PIN untuk Nonaktifkan'}
            </Text>
            <Pressable
              accessibilityRole="button"
              testID="close-pin-modal-btn"
              onPress={onClose}
              style={styles.modalCloseBtn}
            >
              <Feather name="x" size={20} color={colors.text} />
            </Pressable>
          </View>

          <PinKeypad
            testID="settings-pin-keypad"
            pinLength={6}
            onComplete={onComplete}
            errorMessage={errorMessage}
            resetKey={mode}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.space4,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.space5,
    gap: spacing.space3,
    elevation: 6,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalCloseBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
