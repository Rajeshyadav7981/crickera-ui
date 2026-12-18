import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, Text, Modal, StyleSheet, TouchableOpacity, ActivityIndicator, AppState, Linking,
  TouchableWithoutFeedback,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, FONTS } from '../../theme';
import { paymentsAPI } from '../../services/api';
import { errorDetail, formatPrice, periodLabel } from '../../utils/walletFormat';

const POLL_ATTEMPTS = 8;
const POLL_INTERVAL_MS = 2500;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const newKey = () => `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

/**
 * Bottom sheet that buys a pack or plan. `item` is { kind: 'pack' | 'plan', ...catalog row }.
 * Demo provider: confirms in-app (no money moves). Razorpay: opens the hosted
 * checkout in the browser, then checks the order when the user returns.
 */
const PurchaseSheet = ({ item, provider, onClose, onPaid }) => {
  const insets = useSafeAreaInsets();
  const [phase, setPhase] = useState('review');
  const [error, setError] = useState(null);
  const orderRef = useRef(null);
  const keyRef = useRef(null);
  const aliveRef = useRef(true);
  const checkingRef = useRef(false);

  useEffect(() => {
    aliveRef.current = true;
    return () => { aliveRef.current = false; };
  }, []);

  useEffect(() => {
    if (!item) return;
    orderRef.current = null;
    keyRef.current = newKey();
    setPhase('review');
    setError(null);
  }, [item]);

  const finish = useCallback((order) => {
    if (!aliveRef.current) return;
    setPhase('paid');
    onPaid?.(order);
  }, [onPaid]);

  const checkOrder = useCallback(async (attempts) => {
    const order = orderRef.current;
    if (!order || checkingRef.current) return;
    checkingRef.current = true;
    try {
      for (let i = 0; i < attempts && aliveRef.current; i += 1) {
        try {
          const res = await paymentsAPI.getOrder(order.id);
          if (res.data?.status === 'paid') { finish(res.data); return; }
          if (res.data?.status !== 'created') break;
        } catch {
          // keep polling through a network blip
        }
        if (i < attempts - 1) await wait(POLL_INTERVAL_MS);
      }
      if (aliveRef.current) setPhase('awaiting');
    } finally {
      checkingRef.current = false;
    }
  }, [finish]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && orderRef.current && orderRef.current.provider !== 'demo') {
        setPhase((p) => (p === 'awaiting' ? 'checking' : p));
        checkOrder(POLL_ATTEMPTS);
      }
    });
    return () => sub.remove();
  }, [checkOrder]);

  const pay = async () => {
    if (!item || phase === 'working') return;
    setPhase('working');
    setError(null);
    try {
      if (!orderRef.current) {
        const res = await paymentsAPI.createOrder(item.kind, item.id, keyRef.current);
        orderRef.current = res.data;
      }
      const order = orderRef.current;
      if (order.status === 'paid') { finish(order); return; }
      if (order.provider === 'demo') {
        const res = await paymentsAPI.confirmDemo(order.id);
        finish(res.data);
        return;
      }
      await Linking.openURL(order.checkout_url);
      if (aliveRef.current) setPhase('awaiting');
    } catch (e) {
      if (!aliveRef.current) return;
      setError(errorDetail(e, 'Payment could not be started. Please try again.'));
      setPhase('review');
    }
  };

  if (!item) return null;
  const isPlan = item.kind === 'plan';
  const busy = phase === 'working' || phase === 'checking';
  const price = formatPrice(item.price_paise, item.currency);
  const lines = isPlan
    ? [
      item.waives_costs ? 'Create matches and tournaments without spending points' : null,
      item.bonus_points > 0 ? `${item.bonus_points} bonus points added now` : null,
      `Valid for 1 ${periodLabel(item.period_days)} · no auto-renewal`,
    ].filter(Boolean)
    : [
      `${item.points} points${item.bonus_points > 0 ? ` + ${item.bonus_points} bonus` : ''}`,
      'Points never expire',
    ];

  return (
    <Modal visible transparent animationType="slide" onRequestClose={() => { if (!busy) onClose(); }}>
      <TouchableWithoutFeedback onPress={() => { if (!busy) onClose(); }}>
        <View style={s.backdrop} />
      </TouchableWithoutFeedback>
      <View style={[s.sheet, { paddingBottom: insets.bottom + 20 }]}>
        <View style={s.grabber} />
        {phase === 'paid' ? (
          <View style={s.center}>
            <MaterialCommunityIcons name="check-circle" size={60} color={COLORS.SUCCESS_LIGHT} />
            <Text style={s.title}>{isPlan ? `${item.name} is active` : `${item.total_points} points added`}</Text>
            <Text style={s.sub}>Thank you! You're all set.</Text>
            <TouchableOpacity style={s.primary} onPress={onClose} activeOpacity={0.85}>
              <Text style={s.primaryText}>Done</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <Text style={s.kicker}>{isPlan ? 'Plan' : 'Points pack'}</Text>
            <View style={s.headRow}>
              <Text style={s.title} numberOfLines={1}>{item.name}</Text>
              <Text style={s.price}>{price}</Text>
            </View>
            {lines.map((line) => (
              <View key={line} style={s.line}>
                <MaterialCommunityIcons name="check" size={16} color={COLORS.SUCCESS_LIGHT} />
                <Text style={s.lineText}>{line}</Text>
              </View>
            ))}

            {provider === 'demo' ? (
              <View style={s.note}>
                <MaterialCommunityIcons name="information-outline" size={15} color={COLORS.WARNING_LIGHT} />
                <Text style={s.noteText}>Demo payment — no money is charged.</Text>
              </View>
            ) : null}
            {phase === 'awaiting' || phase === 'checking' ? (
              <View style={s.note}>
                <MaterialCommunityIcons name="clock-outline" size={15} color={COLORS.ACCENT_LIGHT} />
                <Text style={s.noteText}>
                  Finish the payment in your browser. It shows up here as soon as it's confirmed.
                </Text>
              </View>
            ) : null}
            {error ? <Text style={s.error}>{error}</Text> : null}

            {phase === 'awaiting' || phase === 'checking' ? (
              <>
                <TouchableOpacity
                  style={[s.primary, busy && s.disabled]}
                  disabled={busy}
                  activeOpacity={0.85}
                  onPress={() => { setPhase('checking'); checkOrder(POLL_ATTEMPTS); }}
                >
                  {busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={s.primaryText}>I've paid — check status</Text>}
                </TouchableOpacity>
                <TouchableOpacity style={s.secondary} disabled={busy} onPress={pay}>
                  <Text style={s.secondaryText}>Open payment page again</Text>
                </TouchableOpacity>
              </>
            ) : (
              <TouchableOpacity style={[s.primary, busy && s.disabled]} disabled={busy} activeOpacity={0.85} onPress={pay}>
                {busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={s.primaryText}>Pay {price}</Text>}
              </TouchableOpacity>
            )}
            <TouchableOpacity style={s.secondary} disabled={busy} onPress={onClose}>
              <Text style={s.secondaryText}>{phase === 'awaiting' ? 'Close' : 'Cancel'}</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </Modal>
  );
};

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: {
    backgroundColor: COLORS.CARD, borderTopLeftRadius: 22, borderTopRightRadius: 22,
    paddingHorizontal: 20, paddingTop: 10, borderTopWidth: 1, borderColor: COLORS.BORDER,
  },
  grabber: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: COLORS.BORDER, marginBottom: 16 },
  center: { alignItems: 'center', paddingTop: 8 },
  kicker: { fontFamily: FONTS.family, fontSize: 11, fontWeight: '800', color: COLORS.TEXT_MUTED, textTransform: 'uppercase', letterSpacing: 1 },
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 4, marginBottom: 14 },
  title: { flexShrink: 1, fontFamily: FONTS.family, fontSize: 21, fontWeight: '900', color: COLORS.TEXT },
  price: { fontFamily: FONTS.family, fontSize: 21, fontWeight: '900', color: COLORS.ACCENT_LIGHT },
  sub: { fontFamily: FONTS.family, fontSize: 14.5, color: COLORS.TEXT_MUTED, marginTop: 6, marginBottom: 20, textAlign: 'center' },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 9 },
  lineText: { flex: 1, fontFamily: FONTS.family, fontSize: 14.5, color: COLORS.TEXT, lineHeight: 20 },
  note: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 8,
    backgroundColor: COLORS.BG, borderRadius: 10, padding: 11, borderWidth: 1, borderColor: COLORS.BORDER,
  },
  noteText: { flex: 1, fontFamily: FONTS.family, fontSize: 12.5, color: COLORS.TEXT_SECONDARY, lineHeight: 18 },
  error: { fontFamily: FONTS.family, fontSize: 13, color: COLORS.DANGER_LIGHT, marginTop: 10 },
  primary: { alignSelf: 'stretch', backgroundColor: COLORS.ACCENT, borderRadius: 14, minHeight: 52, alignItems: 'center', justifyContent: 'center', marginTop: 18 },
  primaryText: { fontFamily: FONTS.family, fontSize: 16, fontWeight: '800', color: '#FFFFFF' },
  disabled: { opacity: 0.6 },
  secondary: { alignSelf: 'stretch', minHeight: 46, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  secondaryText: { fontFamily: FONTS.family, fontSize: 14.5, fontWeight: '700', color: COLORS.TEXT_MUTED },
});

export default PurchaseSheet;
