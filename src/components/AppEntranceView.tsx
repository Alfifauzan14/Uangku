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
  startAnimation?: boolean;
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

export function AppEntranceView({
  children,
  style,
  startAnimation = true,
}: AppEntranceViewProps) {
  const { isDark, colors } = useAppTheme();
  const [overlayVisible, setOverlayVisible] = useState(
    () => !isWebReducedMotion()
  );
  const overlayOpacity = useRef(new Animated.Value(1)).current;
  const logoOpacity = useRef(new Animated.Value(0.7)).current;
  const logoScale = useRef(new Animated.Value(0.86)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const textTranslateY = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    if (!overlayVisible || !startAnimation) {
      return;
    }

    let mounted = true;

    const entranceAnimation = Animated.sequence([
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 320,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(logoScale, {
          toValue: 1,
          duration: 460,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.sequence([
          Animated.delay(80),
          Animated.parallel([
            Animated.timing(textOpacity, {
              toValue: 1,
              duration: 400,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
            Animated.timing(textTranslateY, {
              toValue: 0,
              duration: 400,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
          ]),
        ]),
      ]),
      Animated.delay(520),
      Animated.parallel([
        Animated.timing(overlayOpacity, {
          toValue: 0,
          duration: 360,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(logoScale, {
          toValue: 1.05,
          duration: 360,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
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
  }, [
    logoOpacity,
    logoScale,
    overlayOpacity,
    overlayVisible,
    startAnimation,
    textOpacity,
    textTranslateY,
  ]);

  const backgroundColor = isDark ? '#0C0E0D' : '#F6F7F4';

  return (
    <View style={[styles.fill, { backgroundColor }, style]}>
      {children}
      {overlayVisible ? (
        <Animated.View
          testID="app-entrance-overlay"
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[
            StyleSheet.absoluteFill,
            styles.overlay,
            { backgroundColor, opacity: overlayOpacity },
          ]}
        >
          <View style={styles.brandGroup}>
            <Animated.View
              testID="app-entrance-logo"
              style={{
                opacity: logoOpacity,
                transform: [{ scale: logoScale }],
              }}
            >
              <Image
                source={SPLASH_LOGO}
                style={styles.logoImage}
                resizeMode="contain"
                accessibilityIgnoresInvertColors
              />
            </Animated.View>
            <Animated.View
              style={[
                styles.textGroup,
                {
                  opacity: textOpacity,
                  transform: [{ translateY: textTranslateY }],
                },
              ]}
            >
              <Text style={[styles.title, { color: colors.text }]}>Uangku</Text>
              <Text style={[styles.subtitle, { color: colors.muted }]}>
                Catatan keuangan pribadi
              </Text>
            </Animated.View>
          </View>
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
    gap: 10,
  },
  logoImage: {
    width: 96,
    height: 96,
  },
  textGroup: {
    alignItems: 'center',
    gap: 4,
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
