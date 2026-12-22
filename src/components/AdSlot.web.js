import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, FONTS } from '../theme';
import { MONETIZATION_ENABLED } from '../utils/features';

const CLIENT = (process.env.EXPO_PUBLIC_ADSENSE_CLIENT || '').trim();
const DEFAULT_SLOT = (process.env.EXPO_PUBLIC_ADSENSE_SLOT || '').trim();
const SLOTS = {
  home: process.env.EXPO_PUBLIC_ADSENSE_SLOT_HOME,
  match: process.env.EXPO_PUBLIC_ADSENSE_SLOT_MATCH,
  scorecard: process.env.EXPO_PUBLIC_ADSENSE_SLOT_SCORECARD,
  table: process.env.EXPO_PUBLIC_ADSENSE_SLOT_TABLE,
};
const TEST_ADS = __DEV__ || process.env.EXPO_PUBLIC_ADSENSE_TEST === 'true';
const SHOW_PLACEHOLDER = process.env.EXPO_PUBLIC_ADS_PLACEHOLDER !== 'false';

const loadScript = () => {
  if (document.querySelector('script[src*="adsbygoogle.js"]')) return;
  const el = document.createElement('script');
  el.async = true;
  el.crossOrigin = 'anonymous';
  el.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${CLIENT}`;
  document.head.appendChild(el);
};

function WebAdSlot({ placement, style }) {
  const slot = (SLOTS[placement] || '').trim() || DEFAULT_SLOT;
  const live = Boolean(CLIENT && slot);
  const requested = useRef(false);

  useEffect(() => {
    if (!live || requested.current) return;
    requested.current = true;
    loadScript();
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (e) {
      if (__DEV__) console.warn('[AdSlot]', e?.message);
    }
  }, [live]);

  if (live) {
    return (
      <View style={[s.wrap, style]}>
        <ins
          className="adsbygoogle"
          style={{ display: 'block', width: '100%' }}
          data-ad-client={CLIENT}
          data-ad-slot={slot}
          data-ad-format="auto"
          data-full-width-responsive="true"
          {...(TEST_ADS ? { 'data-adtest': 'on' } : {})}
        />
      </View>
    );
  }

  if (!SHOW_PLACEHOLDER) return null;

  return (
    <View style={[s.wrap, s.placeholder, style]}>
      <Text style={s.label}>Ad space</Text>
      <Text style={s.hint}>Sponsored content will appear here</Text>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { marginHorizontal: 16, marginVertical: 12, minHeight: 90, overflow: 'hidden' },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.BORDER_LIGHT,
    backgroundColor: COLORS.CARD,
  },
  label: { ...FONTS.semibold, fontSize: 12, letterSpacing: 1, textTransform: 'uppercase', color: COLORS.TEXT_MUTED },
  hint: { ...FONTS.regular, fontSize: 11, marginTop: 4, color: COLORS.TEXT_HINT },
});

export default MONETIZATION_ENABLED ? WebAdSlot : () => null;
