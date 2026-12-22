import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { COLORS, FONTS, CARD_SHADOW } from '../theme';

const SegmentedTabs = ({ options, value, onChange, compact = false, style }) => (
  <View style={[s.wrap, compact && s.wrapCompact, style]}>
    {options.map((o) => {
      const on = o.key === value;
      return (
        <TouchableOpacity key={o.key} activeOpacity={0.8} onPress={() => onChange(o.key)} style={[s.tab, compact && s.tabCompact, on && s.tabOn]}>
          <Text style={[s.text, compact && s.textCompact, on && s.textOn]}>{o.label}</Text>
        </TouchableOpacity>
      );
    })}
  </View>
);

const s = StyleSheet.create({
  wrap: { flexDirection: 'row', backgroundColor: COLORS.SURFACE, borderRadius: 14, borderWidth: 1, borderColor: COLORS.BORDER, padding: 4 },
  wrapCompact: { borderRadius: 10, padding: 2, borderWidth: 0 },
  tab: { flexGrow: 1, flexBasis: 0, alignItems: 'center', paddingVertical: 9, borderRadius: 11 },
  tabCompact: { flexGrow: 0, flexBasis: 'auto', paddingVertical: 5, paddingHorizontal: 11, borderRadius: 8 },
  tabOn: { backgroundColor: COLORS.CARD, ...CARD_SHADOW, shadowOpacity: 0.08, elevation: 2 },
  text: { fontFamily: FONTS.family, fontSize: 13, fontWeight: '800', color: COLORS.TEXT_MUTED },
  textCompact: { fontSize: 11.5 },
  textOn: { color: COLORS.ACCENT_LIGHT },
});

export default React.memo(SegmentedTabs);
