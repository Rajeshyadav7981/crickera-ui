import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { pointsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { COLORS, FONTS } from '../theme';

/**
 * Compact wallet chip showing the user's points balance. Refreshes whenever the
 * screen regains focus (so it reflects points spent creating matches/tournaments).
 * Tapping explains what points are for.
 */
const PointsPill = ({ compact = false, onPress }) => {
  const { user } = useAuth();
  const [data, setData] = useState({ balance: user?.points ?? null, costs: null });

  useFocusEffect(useCallback(() => {
    let alive = true;
    pointsAPI.get()
      .then((r) => { if (alive) setData({ balance: r.data?.balance ?? 0, costs: r.data?.costs || null }); })
      .catch(() => {});
    return () => { alive = false; };
  }, []));

  const balance = data.balance != null ? data.balance : (user?.points ?? 0);

  const handlePress = () => {
    if (onPress) return onPress();
    const c = data.costs || {};
    Alert.alert(
      'Your Points',
      `You have ${balance} points.\n\n` +
      `Points are spent to create and start games:\n` +
      `• Start a match — ${c.match ?? 10} pts\n` +
      `• Create a tournament — ${c.tournament ?? 100} pts\n` +
      `• Start a tournament match — ${c.scheduled_match ?? 5} pts\n\n` +
      `Top-ups are coming soon.`,
      [{ text: 'Got it' }],
    );
  };

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={handlePress}
      style={[s.pill, compact && s.compact]}
    >
      <MaterialCommunityIcons name="circle-multiple" size={compact ? 15 : 17} color={COLORS.GOLD} />
      <Text style={[s.num, compact && s.numCompact]}>{balance}</Text>
      {!compact && <Text style={s.lbl}>pts</Text>}
    </TouchableOpacity>
  );
};

const s = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255,215,0,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.28)',
  },
  compact: { paddingHorizontal: 10, paddingVertical: 5, gap: 5 },
  num: {
    fontFamily: FONTS.family,
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.GOLD,
    fontVariant: ['tabular-nums'],
  },
  numCompact: { fontSize: 13.5 },
  lbl: {
    fontFamily: FONTS.family,
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(255,215,0,0.7)',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
});

export default PointsPill;
