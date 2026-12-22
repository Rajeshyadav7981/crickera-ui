import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS, FONTS } from '../theme';
import { ui } from '../styles/shared';

const SectionHeader = ({ title, onSeeAll, actionLabel = 'See all', live = false, style }) => (
  <View style={[styles.header, style]}>
    <View style={styles.left}>
      {live ? <View style={styles.dot} /> : null}
      <Text style={styles.title}>{title}</Text>
    </View>
    {onSeeAll && (
      <TouchableOpacity onPress={onSeeAll} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
        <Text style={ui.link}>{actionLabel}</Text>
      </TouchableOpacity>
    )}
  </View>
);

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 20, paddingBottom: 10 },
  left: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.LIVE },
  title: { fontFamily: FONTS.family, fontSize: 16.5, fontWeight: '800', color: COLORS.TEXT, letterSpacing: -0.2 },
});

export default React.memo(SectionHeader);
