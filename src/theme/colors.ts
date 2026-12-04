import type { CategoryColorKey } from '../types/models';

export interface ThemePalette {
  ground: string;
  surface: string;
  raised: string;
  active: string;
  border: string;
  rule: string;
  control: string;
  text: string;
  muted: string;
  faint: string;
  primary: string;
  primaryText: string;
  accent: string;
  accentSoft: string;
  accentInk: string;
  heroSurface: string;
  heroSubSurface: string;
  heroText: string;
  heroMuted: string;
  heroBorder: string;
  tabActiveBg: string;
  tabActiveInk: string;
  positiveText: string;
  positivePillBg: string;
  positivePillInk: string;
  warningText: string;
  warningPillBg: string;
  warningPillInk: string;
  warningPillBorder: string;
  dangerText: string;
  dangerPillBg: string;
  dangerPillInk: string;
  dangerBorder: string;
}

export interface CategoryHuePair {
  bg: string;
  ink: string;
  chart: string;
  label: string;
}

export const lightPalette: ThemePalette = {
  ground: '#F6F7F4',
  surface: '#FFFFFF',
  raised: '#EFF2EC',
  active: '#E5EAD9',
  border: '#E5E8E1',
  rule: '#EEF0EA',
  control: '#CFD5CA',
  text: '#121413',
  muted: '#555C57',
  faint: '#676F69',
  primary: '#C5F02E',
  primaryText: '#121413',
  accent: '#4A7C10',
  accentSoft: '#EDF9C8',
  accentInk: '#1F3B05',
  heroSurface: '#F2FAD8',
  heroSubSurface: '#FFFFFF',
  heroText: '#121413',
  heroMuted: '#4B534C',
  heroBorder: '#DFEEB5',
  tabActiveBg: '#C5F02E',
  tabActiveInk: '#121413',
  positiveText: '#1E6F2B',
  positivePillBg: '#E6F7E8',
  positivePillInk: '#155320',
  warningText: '#9A4B06',
  warningPillBg: '#FEF5DC',
  warningPillInk: '#7C3A05',
  warningPillBorder: '#F5D68A',
  dangerText: '#B91C1C',
  dangerPillBg: '#FEECEB',
  dangerPillInk: '#8B1515',
  dangerBorder: '#F7C6C4',
};

export const darkPalette: ThemePalette = {
  ground: '#0C0E0D',
  surface: '#161817',
  raised: '#202321',
  active: '#2A2E2B',
  border: '#262A27',
  rule: '#222523',
  control: '#393E3B',
  text: '#F7F9F7',
  muted: '#A4ACA6',
  faint: '#879089',
  primary: '#C5F02E',
  primaryText: '#121413',
  accent: '#C5F02E',
  accentSoft: '#232C15',
  accentInk: '#D7F768',
  heroSurface: '#F5F7F2',
  heroSubSurface: '#E8EBE4',
  heroText: '#121413',
  heroMuted: '#4F5651',
  heroBorder: '#E2E6DD',
  tabActiveBg: '#E2F2DF',
  tabActiveInk: '#121413',
  positiveText: '#C5F02E',
  positivePillBg: '#1E2E17',
  positivePillInk: '#C5F02E',
  warningText: '#F5B841',
  warningPillBg: '#2C2412',
  warningPillInk: '#F7C75E',
  warningPillBorder: '#5C4818',
  dangerText: '#F87171',
  dangerPillBg: '#30181A',
  dangerPillInk: '#FCA5A5',
  dangerBorder: '#5C2629',
};

export const categoryHuesLight: Record<CategoryColorKey, CategoryHuePair> = {
  amber: {
    bg: '#FEF3C7',
    ink: '#A16207',
    chart: '#84CC16',
    label: 'Kuning Amber',
  },
  cobalt: {
    bg: '#E0F2FE',
    ink: '#0369A1',
    chart: '#0284C7',
    label: 'Biru Kobalt',
  },
  teal: {
    bg: '#DCF5EA',
    ink: '#1F5C43',
    chart: '#2D6A4F',
    label: 'Hijau Toska',
  },
  terracotta: {
    bg: '#FFEDD5',
    ink: '#C2410C',
    chart: '#EF4444',
    label: 'Terakota',
  },
  plum: {
    bg: '#FCE7F3',
    ink: '#BE185D',
    chart: '#EC4899',
    label: 'Merah Plum',
  },
  violet: {
    bg: '#EDE9FE',
    ink: '#6D28D9',
    chart: '#8B5CF6',
    label: 'Ungu Lembayung',
  },
  green: {
    bg: '#E9F9C6',
    ink: '#3F6212',
    chart: '#65A30D',
    label: 'Hijau Daun',
  },
};

export const categoryHuesDark: Record<CategoryColorKey, CategoryHuePair> = {
  amber: {
    bg: '#2E2511',
    ink: '#FDE047',
    chart: '#C5F02E',
    label: 'Kuning Amber',
  },
  cobalt: {
    bg: '#132638',
    ink: '#7DD3FC',
    chart: '#94A3B8',
    label: 'Biru Kobalt',
  },
  teal: {
    bg: '#162C24',
    ink: '#6EE7B7',
    chart: '#B8C9BD',
    label: 'Hijau Toska',
  },
  terracotta: {
    bg: '#331D16',
    ink: '#FCA5A5',
    chart: '#FCA5A5',
    label: 'Terakota',
  },
  plum: {
    bg: '#331626',
    ink: '#F472B6',
    chart: '#F472B6',
    label: 'Merah Plum',
  },
  violet: {
    bg: '#251B3D',
    ink: '#C4B5FD',
    chart: '#C4B5FD',
    label: 'Ungu Lembayung',
  },
  green: {
    bg: '#232F12',
    ink: '#D9F99D',
    chart: '#ECFCCB',
    label: 'Hijau Daun',
  },
};

export const CATEGORY_COLOR_KEYS: CategoryColorKey[] = [
  'amber',
  'cobalt',
  'teal',
  'terracotta',
  'plum',
  'violet',
  'green',
];
