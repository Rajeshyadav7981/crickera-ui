import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, FONTS } from '../theme';

const TONES = {
  live: { bg: COLORS.LIVE_BG, fg: COLORS.LIVE },
  upcoming: { bg: COLORS.WARNING_BG, fg: COLORS.WARNING_LIGHT },
  completed: { bg: COLORS.SUCCESS_BG, fg: COLORS.SUCCESS_LIGHT },
  draft: { bg: COLORS.SURFACE, fg: COLORS.TEXT_SECONDARY },
  info: { bg: COLORS.ACCENT_SOFT, fg: COLORS.ACCENT_LIGHT },
  glass: { bg: 'rgba(255,255,255,0.2)', fg: '#fff' },
};

const StatusPill = ({ label, tone = 'info', dot = false, style }) => {
  const t = TONES[tone] || TONES.info;
  return (
    <View style={[s.pill, { backgroundColor: t.bg }, style]}>
      {dot ? <View style={[s.dot, { backgroundColor: tone === 'glass' ? '#FF6B6E' : t.fg }]} /> : null}
      <Text style={[s.text, { color: t.fg }]} numberOfLines={1}>{label}</Text>
    </View>
  );
};

const s = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, alignSelf: 'flex-start' },
  dot: { width: 6, height: 6, borderRadius: 3 },
  text: { fontFamily: FONTS.family, fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
});

export default React.memo(StatusPill);
