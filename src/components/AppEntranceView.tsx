import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  Platform,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useAppTheme } from '../context/ThemeContext';

export interface AppEntranceViewProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const SPLASH_LOGO = require('../../assets/images/uangku-splash.png') as ImageSourcePropType;

function isWebReducedMotion(): boolean {
  if (
    Platform.OS !== 'web' ||
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function AppEntranceView({ children, style }: AppEntranceViewProps) {
  const { isDark, colors } = useAppTheme();
  const [overlayVisible, setOverlayVisible] = useState(() => !isWebReducedMotion());
  const overlayOpacity = useRef(new Animated.Value(1)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    if (!overlayVisible) {
      return;
    }

    let mounted = true;

    const entranceAnimation = Animated.sequence([
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 280,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(logoScale, {
          toValue: 1,
          duration: 320,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
      Animated.timing(overlayOpacity, {
        toValue: 0,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]);

    entranceAnimation.start(({ finished }) => {
      if (mounted && finished) {
        setOverlayVisible(false);
      }
    });

    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted && enabled) {
          entranceAnimation.stop();
          setOverlayVisible(false);
        }
      })
      .catch(() => {});

    return () => {
      mounted = false;
      entranceAnimation.stop();
    };
  }, [logoOpacity, logoScale, overlayOpacity, overlayVisible]);

  const backgroundColor = isDark ? '#0C0E0D' : '#F6F7F4';

  return (
    <View style={[styles.fill, { backgroundColor }, style]}>
      {children}
      {overlayVisible ? (
        <Animated.View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[
            StyleSheet.absoluteFill,
            styles.overlay,
            { backgroundColor, opacity: overlayOpacity },
          ]}
        >
          <Animated.View
            style={[
              styles.brandGroup,
              {
                opacity: logoOpacity,
                transform: [{ scale: logoScale }],
              },
            ]}
          >
            <Image
              source={SPLASH_LOGO}
              style={styles.logoImage}
              resizeMode="contain"
              accessibilityIgnoresInvertColors
            />
            <Text style={[styles.title, { color: colors.text }]}>Uangku</Text>
            <Text style={[styles.subtitle, { color: colors.muted }]}>
              Catatan keuangan pribadi
            </Text>
          </Animated.View>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  overlay: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },
  brandGroup: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  logoImage: {
    width: 88,
    height: 88,
    borderRadius: 24,
    marginBottom: 8,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '500',
  },
});
