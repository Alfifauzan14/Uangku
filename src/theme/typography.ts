import { Platform, type TextStyle } from 'react-native';

export const fontFamilies = {
  regular: 'Manrope_400Regular',
  medium: 'Manrope_500Medium',
  semiBold: 'Manrope_600SemiBold',
} as const;

const tabularStyle: TextStyle = Platform.select({
  web: {
    fontVariantNumeric: 'tabular-nums',
  } as TextStyle,
  default: {
    fontVariant: ['tabular-nums'],
  },
});

export const typography = {
  kpiLead: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.5,
    ...tabularStyle,
  } satisfies TextStyle,
  title: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 24,
    lineHeight: 30,
  } satisfies TextStyle,
  kpiSub: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 20,
    lineHeight: 26,
    ...tabularStyle,
  } satisfies TextStyle,
  section: {
    fontFamily: fontFamilies.medium,
    fontSize: 18,
    lineHeight: 24,
  } satisfies TextStyle,
  body: {
    fontFamily: fontFamilies.regular,
    fontSize: 16,
    lineHeight: 22,
  } satisfies TextStyle,
  bodyMedium: {
    fontFamily: fontFamilies.medium,
    fontSize: 16,
    lineHeight: 22,
  } satisfies TextStyle,
  amountRow: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 16,
    lineHeight: 22,
    ...tabularStyle,
  } satisfies TextStyle,
  small: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    lineHeight: 20,
  } satisfies TextStyle,
  smallMedium: {
    fontFamily: fontFamilies.medium,
    fontSize: 14,
    lineHeight: 20,
  } satisfies TextStyle,
  meta: {
    fontFamily: fontFamilies.medium,
    fontSize: 12,
    lineHeight: 16,
  } satisfies TextStyle,
  metaTabular: {
    fontFamily: fontFamilies.medium,
    fontSize: 12,
    lineHeight: 16,
    ...tabularStyle,
  } satisfies TextStyle,
} as const;
