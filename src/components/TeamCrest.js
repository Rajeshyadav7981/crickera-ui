import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, FONTS } from '../theme';
import { initials } from '../utils/matchFormat';

const TeamCrest = ({ name, label, color, size = 28, glass = false }) => (
  <View style={[s.crest, { width: size, height: size, borderRadius: size * 0.32, backgroundColor: glass ? 'rgba(255,255,255,0.2)' : color || COLORS.ACCENT }]}>
    <Text style={[s.text, { fontSize: size * 0.36 }]}>{(label || initials(name)).slice(0, 3).toUpperCase()}</Text>
  </View>
);

const s = StyleSheet.create({
  crest: { alignItems: 'center', justifyContent: 'center' },
  text: { fontFamily: FONTS.family, fontWeight: '800', color: '#fff' },
});

export default React.memo(TeamCrest);
