// CRIXONE Theme System
// Single source of truth for colours, gradients, fonts and spacing.
// index.js calls loadTheme() before any screen is loaded, so every
// StyleSheet picks up the saved light/dark choice.
import AsyncStorage from '@react-native-async-storage/async-storage';

// ══════ DARK PALETTE ══════
const DARK_COLORS = {
  BG: '#0A0F18', BG_LIGHT: '#0E1520', BG_DEEP: '#070B12',
  CARD: '#131B28', CARD_ELEVATED: '#182233',
  SURFACE: '#1C2738', SURFACE_LIGHT: '#243247', SURFACE_HIGHLIGHT: '#1F2B3D',
  BORDER: '#1F2B3D', BORDER_LIGHT: '#2B3A51',
  TEXT: '#F1F6FD', TEXT_SECONDARY: '#B5C2D6', TEXT_MUTED: '#7D8CA3', TEXT_HINT: '#55637A',
  ACCENT: '#1E88E5', ACCENT_LIGHT: '#42A5F5', ACCENT_DARK: '#1565C0',
  ACCENT_SOFT: 'rgba(30,136,229,0.15)', ACCENT_SOFT_BORDER: 'rgba(30,136,229,0.3)',
  DANGER: '#E53935', DANGER_LIGHT: '#FF5252', DANGER_SOFT: 'rgba(229,57,53,0.15)',
  LIVE: '#FF3B30', LIVE_BG: 'rgba(255,59,48,0.15)',
  SUCCESS: '#4CAF50', SUCCESS_LIGHT: '#22C55E', SUCCESS_BG: 'rgba(76,175,80,0.15)',
  WARNING: '#FF9800', WARNING_LIGHT: '#F59E0B', WARNING_BG: 'rgba(255,152,0,0.15)',
  INFO: '#2196F3', INFO_LIGHT: '#3B82F6', INFO_BG: 'rgba(33,150,243,0.15)',
  COMPLETED: '#9E9E9E', COMPLETED_BG: 'rgba(158,158,158,0.15)',
  GREEN: '#4CAF50', GREEN_LIGHT: '#16A34A', RED: '#EF4444', RED_DARK: '#B91C1C',
  GOLD: '#FFD700', PURPLE: '#8B5CF6', INDIGO: '#6366F1', INDIGO_LIGHT: '#818CF8',
  WHITE: '#FFFFFF', BLACK: '#000000',
  OVERLAY: 'rgba(0,0,0,0.7)', OVERLAY_DEEP: 'rgba(0,0,0,0.78)', SHADOW: '#000000',
  // Surface tints — frequently used overlays/glows
  WHITE_06: 'rgba(255,255,255,0.06)',
  WHITE_08: 'rgba(255,255,255,0.08)',
  WHITE_04: 'rgba(255,255,255,0.04)',
  BLACK_30: 'rgba(0,0,0,0.30)',
  BLACK_40: 'rgba(0,0,0,0.40)',
  BLACK_60: 'rgba(0,0,0,0.60)',
};

// ══════ LIGHT PALETTE ══════
const LIGHT_COLORS = {
  BG: '#F4F8FE', BG_LIGHT: '#FFFFFF', BG_DEEP: '#E6F0FB',
  CARD: '#FFFFFF', CARD_ELEVATED: '#F7FAFE',
  SURFACE: '#EEF5FD', SURFACE_LIGHT: '#E3EEFA', SURFACE_HIGHLIGHT: '#DCE9F8',
  BORDER: '#DDE9F7', BORDER_LIGHT: '#C9DBF0',
  TEXT: '#0B1B33', TEXT_SECONDARY: '#42536B', TEXT_MUTED: '#7A8AA2', TEXT_HINT: '#A6B4C8',
  ACCENT: '#1E88E5', ACCENT_LIGHT: '#1565C0', ACCENT_DARK: '#1565C0',
  ACCENT_SOFT: 'rgba(30,136,229,0.08)', ACCENT_SOFT_BORDER: 'rgba(30,136,229,0.2)',
  DANGER: '#D32F2F', DANGER_LIGHT: '#E53935', DANGER_SOFT: 'rgba(211,47,47,0.08)',
  LIVE: '#D32F2F', LIVE_BG: 'rgba(211,47,47,0.08)',
  SUCCESS: '#2E7D32', SUCCESS_LIGHT: '#16A34A', SUCCESS_BG: 'rgba(46,125,50,0.08)',
  WARNING: '#E65100', WARNING_LIGHT: '#B7791F', WARNING_BG: 'rgba(230,81,0,0.08)',
  INFO: '#1565C0', INFO_LIGHT: '#3B82F6', INFO_BG: 'rgba(21,101,192,0.08)',
  COMPLETED: '#757575', COMPLETED_BG: 'rgba(117,117,117,0.08)',
  GREEN: '#2E7D32', GREEN_LIGHT: '#16A34A', RED: '#DC2626', RED_DARK: '#991B1B',
  GOLD: '#D4A017', PURPLE: '#7C3AED', INDIGO: '#4F46E5', INDIGO_LIGHT: '#6366F1',
  WHITE: '#FFFFFF', BLACK: '#000000',
  OVERLAY: 'rgba(11,27,51,0.4)', OVERLAY_DEEP: 'rgba(11,27,51,0.55)', SHADOW: '#1565C0',
  WHITE_06: 'rgba(30,136,229,0.06)',
  WHITE_08: 'rgba(30,136,229,0.08)',
  WHITE_04: 'rgba(30,136,229,0.04)',
  BLACK_30: 'rgba(0,0,0,0.18)',
  BLACK_40: 'rgba(0,0,0,0.25)',
  BLACK_60: 'rgba(0,0,0,0.40)',
};

const DARK_GRADIENTS = {
  SCREEN: ['#0A0F18', '#0E1520', '#0A0F18'],
  HEADER: ['#131B28', '#0A0F18'],
  CARD: ['#182233', '#131B28'],
  CARD_HOVER: ['#1C2738', '#182233'],
  PRIMARY: ['#1E88E5', '#1565C0'],
  PRIMARY_LIGHT: ['#42A5F5', '#1E88E5'],
  PRIMARY_SOFT: ['rgba(30,136,229,0.2)', 'rgba(30,136,229,0.05)'],
  RED: ['#E53935', '#C62828'],
  RED_LIGHT: ['#FF5252', '#E53935'],
  RED_SOFT: ['rgba(229,57,53,0.2)', 'rgba(229,57,53,0.05)'],
  DARK_FADE: ['rgba(0,0,0,0.8)', 'rgba(0,0,0,0.3)', 'transparent'],
  DARK_UP: ['transparent', 'rgba(0,0,0,0.6)', 'rgba(0,0,0,0.9)'],
  BUTTON: ['#1E88E5', '#1565C0'],
  BUTTON_DARK: ['#243247', '#1C2738'],
  LIVE_PULSE: ['#FF3B30', '#E53935'],
  // Cricket-screen surface gradients (used by HomeTab/MatchDetail/TournamentDetail)
  HERO_DARK: ['#0A0F18', '#0F1A2E', '#12233F'],
  LOADER:    ['#0A1628', '#0F2847', '#0A1628'],
  SLATE_CARD:['#182233', '#131B28'],
  QUICK_ACTION: ['#182233', '#131B28'],
  LIVE_CARD: ['#1E88E5', '#1565C0', '#0B3D91'],
  PHOTO_SHADE: ['rgba(0,0,0,0.25)', 'rgba(0,0,0,0.75)'],
  TEAM_TINT: ['E6', '99'],
};

const LIGHT_GRADIENTS = {
  SCREEN: ['#F4F8FE', '#FFFFFF', '#F4F8FE'],
  HEADER: ['#FFFFFF', '#F4F8FE'],
  CARD: ['#FFFFFF', '#F7FAFE'],
  CARD_HOVER: ['#EEF5FD', '#FFFFFF'],
  PRIMARY: ['#1E88E5', '#1565C0'],
  PRIMARY_LIGHT: ['#42A5F5', '#1E88E5'],
  PRIMARY_SOFT: ['rgba(30,136,229,0.1)', 'rgba(30,136,229,0.02)'],
  RED: ['#E53935', '#C62828'],
  RED_LIGHT: ['#FF5252', '#E53935'],
  RED_SOFT: ['rgba(229,57,53,0.1)', 'rgba(229,57,53,0.02)'],
  DARK_FADE: ['rgba(0,0,0,0.3)', 'rgba(0,0,0,0.1)', 'transparent'],
  DARK_UP: ['transparent', 'rgba(0,0,0,0.15)', 'rgba(0,0,0,0.3)'],
  BUTTON: ['#1E88E5', '#1565C0'],
  BUTTON_DARK: ['#E3EEFA', '#C9DBF0'],
  LIVE_PULSE: ['#D32F2F', '#C62828'],
  HERO_DARK: ['#F4F8FE', '#EEF5FD', '#E6F0FB'],
  LOADER:    ['#F4F8FE', '#E6F0FB', '#F4F8FE'],
  SLATE_CARD:['#FFFFFF', '#F7FAFE'],
  QUICK_ACTION: ['#FFFFFF', '#EEF5FD'],
  LIVE_CARD: ['#1E88E5', '#1565C0', '#0B3D91'],
  PHOTO_SHADE: ['rgba(255,255,255,0.55)', 'rgba(255,255,255,0.9)'],
  TEAM_TINT: ['40', '1F'],
};

// ══════ ACTIVE THEME ══════
// COLORS / GRADIENTS / CARD_SHADOW hold the active theme's values.
const DARK_SHADOW = { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6 };
const LIGHT_SHADOW = { shadowColor: '#1565C0', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.1, shadowRadius: 14, elevation: 3 };

export const COLORS = { ...DARK_COLORS };
export const GRADIENTS = { ...DARK_GRADIENTS };
export const CARD_SHADOW = { ...DARK_SHADOW };

const THEME_KEY = 'app_theme';
let activeMode = 'dark';
export const getThemeMode = () => activeMode;

export const applyTheme = (isDark) => {
  activeMode = isDark ? 'dark' : 'light';
  Object.assign(COLORS, isDark ? DARK_COLORS : LIGHT_COLORS);
  Object.assign(GRADIENTS, isDark ? DARK_GRADIENTS : LIGHT_GRADIENTS);
  Object.assign(CARD_SHADOW, isDark ? DARK_SHADOW : LIGHT_SHADOW);
};

export const loadTheme = async () => {
  try { applyTheme((await AsyncStorage.getItem(THEME_KEY)) !== 'light'); } catch {}
};
export const saveTheme = (mode) => AsyncStorage.setItem(THEME_KEY, mode).catch(() => {});

// STATUS_CONFIG reads from COLORS at call time (not import time)
// so it auto-reflects the current theme
export const STATUS_CONFIG = {
  get live() { return { bg: COLORS.LIVE_BG, text: COLORS.LIVE, chipBg: COLORS.LIVE, chipText: '#fff', label: 'LIVE' }; },
  get in_progress() { return { bg: COLORS.LIVE_BG, text: COLORS.LIVE, chipBg: COLORS.LIVE, chipText: '#fff', label: 'LIVE' }; },
  get upcoming() { return { bg: COLORS.ACCENT_SOFT, text: COLORS.ACCENT_LIGHT, chipBg: COLORS.ACCENT_DARK, chipText: '#fff', label: 'UPCOMING' }; },
  get completed() { return { bg: COLORS.ACCENT_SOFT, text: COLORS.ACCENT, chipBg: COLORS.ACCENT, chipText: '#fff', label: 'COMPLETED' }; },
  get toss() { return { bg: COLORS.WARNING_BG, text: COLORS.WARNING, chipBg: COLORS.WARNING, chipText: '#fff', label: 'TOSS' }; },
  get squad_set() { return { bg: COLORS.WARNING_BG, text: COLORS.WARNING, chipBg: COLORS.WARNING, chipText: '#fff', label: 'SQUAD SET' }; },
  get created() { return { bg: COLORS.COMPLETED_BG, text: COLORS.TEXT_MUTED, chipBg: COLORS.SURFACE, chipText: COLORS.TEXT_SECONDARY, label: 'CREATED' }; },
  get draft() { return { bg: COLORS.COMPLETED_BG, text: COLORS.TEXT_MUTED, chipBg: COLORS.SURFACE, chipText: COLORS.TEXT_SECONDARY, label: 'DRAFT' }; },
  get scheduled() { return { bg: COLORS.WARNING_BG, text: COLORS.WARNING, chipBg: COLORS.WARNING, chipText: '#fff', label: 'SCHEDULED' }; },
};

export const getStatusInfo = (status) => {
  const s = STATUS_CONFIG[status] || {};
  return {
    label: s.label || (status || '').replace(/_/g, ' ').toUpperCase(),
    bg: s.chipBg || COLORS.SURFACE,
    color: s.chipText || COLORS.TEXT_SECONDARY,
    badgeBg: s.bg || COLORS.SURFACE,
    badgeText: s.text || COLORS.TEXT_MUTED,
  };
};

// ══════ DESIGN TOKENS ══════
// Spacing scale (multiples of 4)
export const SPACING = {
  xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32, huge: 40,
};

// Border radius scale
export const RADIUS = {
  xs: 4, sm: 8, md: 10, lg: 12, xl: 14, xxl: 16, pill: 999,
};

// Type scale — sizes only; weights inline since not many variations
export const TYPE = {
  hero: 32,
  h1: 24,
  h2: 20,
  h3: 18,
  body: 15,
  bodySm: 14,
  caption: 13,
  small: 12,
  micro: 11,
  tiny: 10,
};

// ══════ FONT FAMILY ══════
// Single source of truth for app fonts. React Native 0.81 resolves 'System' to
// SF Pro on iOS and Roboto on Android — matches what Match Detail uses. If we
// ever ship a custom font, swap the `family` value here and every screen picks
// it up automatically.
const FONT_FAMILY = 'System';

export const FONTS = {
  family: FONT_FAMILY,
  regular:    { fontFamily: FONT_FAMILY, fontWeight: '400' },
  medium:     { fontFamily: FONT_FAMILY, fontWeight: '500' },
  semibold:   { fontFamily: FONT_FAMILY, fontWeight: '600' },
  bold:       { fontFamily: FONT_FAMILY, fontWeight: '700' },
  extrabold:  { fontFamily: FONT_FAMILY, fontWeight: '800' },
  heavy:      { fontFamily: FONT_FAMILY, fontWeight: '900' },
};

// Emblem / banner gradients for tournaments without a chosen logo
export const BANNERS = [
  ['#42A5F5', '#1565C0'], ['#F6AD55', '#DD6B20'], ['#4DB6AC', '#00796B'], ['#9F7AEA', '#553C9A'],
];

// Button preset gradients
export const BUTTON_GRADIENTS = {
  primary: ['#1E88E5', '#1565C0'],
  warning: ['#FFA726', '#F57C00'],
  danger:  ['#EF4444', '#B91C1C'],
  success: ['#22C55E', '#16A34A'],
};

// Expose palettes for ThemeContext and design reference
export { DARK_COLORS, LIGHT_COLORS, DARK_GRADIENTS, LIGHT_GRADIENTS };
