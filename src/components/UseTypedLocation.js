import React from 'react';
import { Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS } from '../theme';

export default function UseTypedLocation({ text, onPress }) {
  const value = (text || '').trim();
  if (value.length < 3) return null;
  return (
    <TouchableOpacity
      style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 8 }}
      onPress={() => onPress(value)}
      activeOpacity={0.7}
    >
      <MaterialCommunityIcons name="plus-circle-outline" size={16} color={COLORS.ACCENT} style={{ marginRight: 8 }} />
      <Text style={{ flex: 1, fontSize: 13, fontWeight: '600', color: COLORS.ACCENT }} numberOfLines={2}>Use “{value}”</Text>
    </TouchableOpacity>
  );
}
