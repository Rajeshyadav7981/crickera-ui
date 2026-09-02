import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, FONTS } from '../../theme';
import BackButton from '../../components/BackButton';
import { useToast } from '../../components/Toast';
import { pointsAPI } from '../../services/api';

const GOLD = '#FFD700';
const GOLD_SOFT = 'rgba(255,215,0,0.10)';
const GOLD_BORDER = 'rgba(255,215,0,0.28)';

// Point packs shown in-app. Purchasing is not wired to a payment provider yet —
// tapping surfaces a "coming soon" notice so the screen is honest.
const PACKS = [
  { pts: 100, price: '₹49', tag: null },
  { pts: 500, price: '₹199', tag: 'Popular' },
  { pts: 1200, price: '₹399', tag: 'Best value' },
  { pts: 3000, price: '₹899', tag: null },
];

const REASON_LABEL = {
  signup_bonus: 'Welcome bonus',
  match_create: 'Match created',
  tournament_create: 'Tournament created',
  scheduled_match_start: 'Tournament match started',
  purchase: 'Points purchased',
  redeem: 'Points redeemed',
};

const fmtDate = (iso) => {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch { return ''; }
};

const WalletScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [balance, setBalance] = useState(0);
  const [costs, setCosts] = useState({ match: 10, tournament: 100, scheduled_match: 5 });
  const [txns, setTxns] = useState([]);

  const load = useCallback(async () => {
    try {
      const [p, t] = await Promise.all([
        pointsAPI.get(),
        pointsAPI.transactions(30, 0).catch(() => ({ data: [] })),
      ]);
      setBalance(p.data?.balance ?? 0);
      if (p.data?.costs) setCosts(p.data.costs);
      setTxns(Array.isArray(t.data) ? t.data : []);
    } catch {
      // leave last-known values
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onBuy = (pack) => {
    toast.info('Coming soon', `Point top-ups launch shortly — ${pack.pts} points for ${pack.price}.`);
  };

  const COST_ROWS = [
    { icon: 'cricket', label: 'Start a match', cost: costs.match },
    { icon: 'trophy', label: 'Create a tournament', cost: costs.tournament },
    { icon: 'flag-checkered', label: 'Start a tournament match', cost: costs.scheduled_match },
  ];

  const low = balance < (costs.tournament || 100);

  return (
    <View style={[s.container, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <BackButton onPress={() => navigation.goBack()} />
        <Text style={s.headerTitle}>Points</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <View style={s.center}><ActivityIndicator size="large" color={COLORS.ACCENT} /></View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32 }}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={COLORS.ACCENT} />}
        >
          {/* Balance hero */}
          <LinearGradient
            colors={['#1a1608', '#141414', '#0d0d0d']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={s.hero}
          >
            <View style={s.coin}><MaterialCommunityIcons name="circle-multiple" size={26} color={GOLD} /></View>
            <Text style={s.balanceLabel}>Your balance</Text>
            <Text style={s.balanceNum}>{balance}<Text style={s.balanceUnit}> pts</Text></Text>
            {low ? (
              <View style={s.lowWarn}>
                <MaterialCommunityIcons name="alert-circle-outline" size={13} color={COLORS.WARNING_LIGHT} />
                <Text style={s.lowWarnText}>Running low — top up to keep creating tournaments.</Text>
              </View>
            ) : null}
          </LinearGradient>

          {/* Buy points */}
          <Text style={s.sectionLabel}>Get more points</Text>
          <View style={s.packGrid}>
            {PACKS.map((p) => (
              <TouchableOpacity key={p.pts} activeOpacity={0.85} style={s.pack} onPress={() => onBuy(p)}>
                {p.tag ? <View style={s.packTag}><Text style={s.packTagText}>{p.tag}</Text></View> : null}
                <MaterialCommunityIcons name="circle-multiple" size={20} color={GOLD} />
                <Text style={s.packPts}>{p.pts}</Text>
                <Text style={s.packPtsLbl}>points</Text>
                <View style={s.packBuy}><Text style={s.packBuyText}>{p.price}</Text></View>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={s.comingSoon}>Purchases launch soon — you have {balance} points to use now.</Text>

          {/* What points are for */}
          <Text style={s.sectionLabel}>What points are for</Text>
          <View style={s.card}>
            {COST_ROWS.map((r, i) => (
              <View key={r.label} style={[s.costRow, i < COST_ROWS.length - 1 && s.costRowBorder]}>
                <MaterialCommunityIcons name={r.icon} size={18} color={COLORS.ACCENT} />
                <Text style={s.costLabel}>{r.label}</Text>
                <View style={s.costPill}>
                  <MaterialCommunityIcons name="circle-multiple" size={12} color={GOLD} />
                  <Text style={s.costPillText}>{r.cost}</Text>
                </View>
              </View>
            ))}
          </View>

          {/* History */}
          <Text style={s.sectionLabel}>History</Text>
          {txns.length === 0 ? (
            <View style={s.card}><Text style={s.empty}>No transactions yet.</Text></View>
          ) : (
            <View style={s.card}>
              {txns.map((t, i) => {
                const credit = t.delta > 0;
                return (
                  <View key={t.id} style={[s.txRow, i < txns.length - 1 && s.costRowBorder]}>
                    <View style={[s.txIcon, { backgroundColor: credit ? 'rgba(41,209,127,0.12)' : 'rgba(255,255,255,0.05)' }]}>
                      <MaterialCommunityIcons
                        name={credit ? 'plus' : 'minus'}
                        size={14}
                        color={credit ? COLORS.SUCCESS_LIGHT : COLORS.TEXT_MUTED}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.txLabel}>{REASON_LABEL[t.reason] || t.reason}</Text>
                      <Text style={s.txDate}>{fmtDate(t.created_at)}</Text>
                    </View>
                    <Text style={[s.txDelta, { color: credit ? COLORS.SUCCESS_LIGHT : COLORS.TEXT_SECONDARY }]}>
                      {credit ? '+' : ''}{t.delta}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
};

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.BG },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 12, paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: COLORS.BORDER,
  },
  headerTitle: { fontFamily: FONTS.family, fontSize: 18, fontWeight: '800', color: COLORS.TEXT },

  hero: {
    borderRadius: 18, padding: 24, alignItems: 'center',
    borderWidth: 1, borderColor: GOLD_BORDER, marginBottom: 22,
  },
  coin: {
    width: 52, height: 52, borderRadius: 26, backgroundColor: GOLD_SOFT,
    alignItems: 'center', justifyContent: 'center', marginBottom: 12,
    borderWidth: 1, borderColor: GOLD_BORDER,
  },
  balanceLabel: { fontFamily: FONTS.family, fontSize: 12, fontWeight: '700', color: COLORS.TEXT_MUTED, textTransform: 'uppercase', letterSpacing: 1 },
  balanceNum: { fontFamily: FONTS.family, fontSize: 46, fontWeight: '900', color: GOLD, marginTop: 4, fontVariant: ['tabular-nums'] },
  balanceUnit: { fontSize: 18, color: 'rgba(255,215,0,0.6)', fontWeight: '800' },
  lowWarn: {
    flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14,
    backgroundColor: COLORS.WARNING_BG, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 7,
  },
  lowWarnText: { fontFamily: FONTS.family, fontSize: 12, color: COLORS.WARNING_LIGHT, fontWeight: '600' },

  sectionLabel: {
    fontFamily: FONTS.family, fontSize: 12, fontWeight: '800', color: COLORS.TEXT_MUTED,
    textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12, marginTop: 4,
  },
  packGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  pack: {
    width: '47.5%', backgroundColor: COLORS.CARD, borderRadius: 14, padding: 16,
    alignItems: 'center', borderWidth: 1, borderColor: COLORS.BORDER, position: 'relative',
  },
  packTag: {
    position: 'absolute', top: 8, right: 8, backgroundColor: 'rgba(30,136,229,0.15)',
    borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2,
  },
  packTagText: { fontFamily: FONTS.family, fontSize: 8.5, fontWeight: '800', color: COLORS.ACCENT_LIGHT, textTransform: 'uppercase', letterSpacing: 0.5 },
  packPts: { fontFamily: FONTS.family, fontSize: 26, fontWeight: '900', color: COLORS.TEXT, marginTop: 6 },
  packPtsLbl: { fontFamily: FONTS.family, fontSize: 10, color: COLORS.TEXT_MUTED, textTransform: 'uppercase', letterSpacing: 1 },
  packBuy: { marginTop: 12, backgroundColor: GOLD_SOFT, borderWidth: 1, borderColor: GOLD_BORDER, borderRadius: 100, paddingHorizontal: 20, paddingVertical: 7 },
  packBuyText: { fontFamily: FONTS.family, fontSize: 14, fontWeight: '800', color: GOLD },
  comingSoon: { fontFamily: FONTS.family, fontSize: 12, color: COLORS.TEXT_MUTED, textAlign: 'center', marginTop: 12, marginBottom: 22 },

  card: { backgroundColor: COLORS.CARD, borderRadius: 14, borderWidth: 1, borderColor: COLORS.BORDER, marginBottom: 22, overflow: 'hidden' },
  costRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
  costRowBorder: { borderBottomWidth: 1, borderBottomColor: COLORS.BORDER },
  costLabel: { flex: 1, fontFamily: FONTS.family, fontSize: 14.5, color: COLORS.TEXT, fontWeight: '600' },
  costPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: GOLD_SOFT, borderRadius: 100, paddingHorizontal: 10, paddingVertical: 4 },
  costPillText: { fontFamily: FONTS.family, fontSize: 13, fontWeight: '800', color: GOLD, fontVariant: ['tabular-nums'] },

  txRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  txIcon: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  txLabel: { fontFamily: FONTS.family, fontSize: 14, color: COLORS.TEXT, fontWeight: '600' },
  txDate: { fontFamily: FONTS.family, fontSize: 11.5, color: COLORS.TEXT_MUTED, marginTop: 1 },
  txDelta: { fontFamily: FONTS.family, fontSize: 15, fontWeight: '800', fontVariant: ['tabular-nums'] },
  empty: { fontFamily: FONTS.family, fontSize: 13.5, color: COLORS.TEXT_MUTED, padding: 18, textAlign: 'center' },
});

export default WalletScreen;
