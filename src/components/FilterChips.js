import React from 'react';
import { ScrollView, TouchableOpacity, Text, View, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, FONTS } from '../theme';

const FilterChips = ({ options, value, onChange, style }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[s.row, style]} contentContainerStyle={s.content}>
    {options.map((o) => {
      const on = o.key === value;
      return (
        <TouchableOpacity key={o.key} activeOpacity={0.75} onPress={() => onChange(o.key)} style={[s.chip, on && s.chipOn]}>
          {o.dot ? <View style={[s.dot, on && s.dotOn]} /> : null}
          {o.icon ? <MaterialCommunityIcons name={o.icon} size={13} color={on ? '#fff' : COLORS.ACCENT} /> : null}
          <Text style={[s.text, on && s.textOn]}>{o.label}</Text>
          {o.count != null ? <Text style={[s.count, on && s.textOn]}>{o.count}</Text> : null}
        </TouchableOpacity>
      );
    })}
  </ScrollView>
);

const s = StyleSheet.create({
  row: { flexGrow: 0 },
  content: { paddingHorizontal: 16, gap: 8 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 999, backgroundColor: COLORS.CARD, borderWidth: 1, borderColor: COLORS.BORDER,
  },
  chipOn: { backgroundColor: COLORS.ACCENT, borderColor: COLORS.ACCENT },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: COLORS.LIVE },
  dotOn: { backgroundColor: '#fff' },
  text: { fontFamily: FONTS.family, fontSize: 12.5, fontWeight: '700', color: COLORS.TEXT_SECONDARY },
  count: { fontFamily: FONTS.family, fontSize: 11, fontWeight: '700', color: COLORS.TEXT_MUTED },
  textOn: { color: '#fff' },
});

export default React.memo(FilterChips);
