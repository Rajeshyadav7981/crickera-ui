import { StyleSheet } from 'react-native';
import { COLORS, FONTS, CARD_SHADOW } from '../theme';

const text = (size, weight, color, extra) => ({ fontFamily: FONTS.family, fontSize: size, fontWeight: weight, color, ...extra });

export const ui = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.BG },
  card: { backgroundColor: COLORS.CARD, borderRadius: 16, borderWidth: 1, borderColor: COLORS.BORDER, ...CARD_SHADOW },
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  hScroll: { paddingHorizontal: 16, paddingBottom: 6, gap: 12 },

  h1: text(24, '800', COLORS.TEXT, { letterSpacing: -0.5 }),
  title: text(14.5, '800', COLORS.TEXT),
  body: text(14, '700', COLORS.TEXT),
  meta: text(11.5, '600', COLORS.TEXT_MUTED),
  link: text(12.5, '700', COLORS.ACCENT),
  score: text(15, '800', COLORS.TEXT, { fontVariant: ['tabular-nums'] }),
  scoreSub: text(11.5, '600', COLORS.TEXT_MUTED),
  dim: { color: COLORS.TEXT_MUTED },

  onDark: { color: '#fff' },
  onDarkSoft: { color: 'rgba(255,255,255,0.82)' },
  glass: { backgroundColor: 'rgba(255,255,255,0.16)' },
});
