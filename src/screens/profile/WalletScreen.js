import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, FONTS } from '../../theme';
import BackButton from '../../components/BackButton';
import { useToast } from '../../components/Toast';
import RewardedAdModal from '../../components/wallet/RewardedAdModal';
import PurchaseSheet from '../../components/wallet/PurchaseSheet';
import { pointsAPI } from '../../services/api';
import { errorDetail, formatDay, formatPrice, periodLabel } from '../../utils/walletFormat';

const COIN = COLORS.ACCENT_LIGHT;
const COIN_SOFT = COLORS.ACCENT_SOFT;
const COIN_BORDER = COLORS.ACCENT_SOFT_BORDER;

const REASON_LABEL = {
  signup_bonus: 'Welcome bonus',
  opening_balance: 'Opening balance',
  match_create: 'Match created',
  tournament_create: 'Tournament created',
  scheduled_match_start: 'Tournament match started',
  purchase: 'Points purchased',
  plan_bonus: 'Plan bonus points',
  ad_reward: 'Watched an ad',
  refund: 'Refund for deleted match',
  purchase_refund: 'Purchase refunded',
  admin_adjust: 'Adjusted by support',
};

const WalletScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [wallet, setWallet] = useState(null);
  const [adSession, setAdSession] = useState(null);
  const [startingAd, setStartingAd] = useState(false);
  const [buying, setBuying] = useState(null);
  const [now, setNow] = useState(Date.now());
  const aliveRef = useRef(true);

  useEffect(() => {
    aliveRef.current = true;
    return () => { aliveRef.current = false; };
  }, []);

  const load = useCallback(async () => {
    try {
      const res = await pointsAPI.overview();
      if (!aliveRef.current) return;
      setWallet(res.data);
      setFailed(false);
    } catch {
      if (aliveRef.current) setFailed(true);
    } finally {
      if (aliveRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const ads = Platform.OS === 'web' ? null : wallet?.ads;
  const nextAdAt = ads?.next_available_at ? new Date(ads.next_available_at).getTime() : 0;
  const adWait = Math.max(Math.ceil((nextAdAt - now) / 1000), 0);

  useEffect(() => {
    if (!nextAdAt || nextAdAt <= Date.now()) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [nextAdAt]);

  const watchAd = async () => {
    if (startingAd) return;
    setStartingAd(true);
    try {
      const res = await pointsAPI.startAd();
      setAdSession(res.data);
    } catch (e) {
      toast.error('Ad not available', errorDetail(e, 'Please try again in a moment.'));
      load();
    } finally {
      setStartingAd(false);
    }
  };

  const balance = wallet?.balance ?? 0;
  const costs = wallet?.costs || {};
  const subscription = wallet?.subscription;
  const packs = wallet?.packs || [];
  const plans = wallet?.plans || [];
  const txns = wallet?.transactions || [];
  const paymentsOn = !!wallet?.payments?.enabled;
  const covered = !!subscription?.waives_costs;
  const low = !covered && balance < (costs.tournament || 0);
  const adsLeft = ads?.remaining_today ?? 0;
  const adDisabled = startingAd || adsLeft <= 0 || adWait > 0;

  const COST_ROWS = [
    { icon: 'cricket', label: 'Start a match', cost: costs.match },
    { icon: 'trophy', label: 'Create a tournament', cost: costs.tournament },
    { icon: 'flag-checkered', label: 'Start a tournament match', cost: costs.scheduled_match },
  ];

  const openPurchase = (kind, item) => {
    if (!paymentsOn) {
      toast.info('Coming soon', ads?.enabled ? 'Payments are being set up. Watch ads to earn points for now.' : 'Payments are being set up.');
      return;
    }
    setBuying({ ...item, kind });
  };

  let adButtonText = `Watch · +${ads?.reward_points ?? 0}`;
  if (adsLeft <= 0) adButtonText = 'Done for today';
  else if (adWait > 0) adButtonText = `Next in ${adWait}s`;

  return (
    <View style={[s.container, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <BackButton onPress={() => navigation.goBack()} />
        <Text style={s.headerTitle}>Points</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <View style={s.center}><ActivityIndicator size="large" color={COLORS.ACCENT} /></View>
      ) : !wallet ? (
        <View style={s.center}>
          <MaterialCommunityIcons name="wifi-off" size={40} color={COLORS.TEXT_MUTED} />
          <Text style={s.errorTitle}>Couldn't load your points</Text>
          <Text style={s.errorSub}>Check your connection and try again.</Text>
          <TouchableOpacity style={s.retry} onPress={() => { setLoading(true); load(); }} activeOpacity={0.85}>
            <Text style={s.retryText}>Try again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32 }}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={COLORS.ACCENT} />}
        >
          {failed ? (
            <View style={s.staleBar}>
              <MaterialCommunityIcons name="wifi-off" size={13} color={COLORS.WARNING_LIGHT} />
              <Text style={s.staleText}>Offline — showing your last loaded balance.</Text>
            </View>
          ) : null}

          <LinearGradient
            colors={['#0A1628', '#101418', '#0D0D0D']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={s.hero}
          >
            <View style={s.coin}><MaterialCommunityIcons name="circle-multiple" size={26} color={COIN} /></View>
            <Text style={s.balanceLabel}>Your balance</Text>
            <Text style={s.balanceNum}>{balance}<Text style={s.balanceUnit}> pts</Text></Text>
            {subscription ? (
              <View style={s.planChip}>
                <MaterialCommunityIcons name="shield-star" size={14} color={COIN} />
                <Text style={s.planChipText}>{subscription.plan_name} · till {formatDay(subscription.ends_at)}</Text>
              </View>
            ) : null}
            {low ? (
              <View style={s.lowWarn}>
                <MaterialCommunityIcons name="alert-circle-outline" size={13} color={COLORS.WARNING_LIGHT} />
                <Text style={s.lowWarnText}>Running low — top up to keep creating tournaments.</Text>
              </View>
            ) : null}
          </LinearGradient>

          {ads?.enabled ? (
            <>
              <Text style={s.sectionLabel}>Earn free points</Text>
              <View style={[s.card, s.adCard]}>
                <View style={s.adIcon}><MaterialCommunityIcons name="play-circle" size={24} color={COIN} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={s.adTitle}>Watch a short ad</Text>
                  <Text style={s.adSub}>{adsLeft} of {ads.daily_limit} left today</Text>
                </View>
                <TouchableOpacity
                  style={[s.adBtn, adDisabled && s.adBtnDisabled]}
                  disabled={adDisabled}
                  onPress={watchAd}
                  activeOpacity={0.85}
                >
                  {startingAd
                    ? <ActivityIndicator size="small" color={COIN} />
                    : <Text style={s.adBtnText}>{adButtonText}</Text>}
                </TouchableOpacity>
              </View>
            </>
          ) : null}

          {plans.length > 0 ? (
            <>
              <Text style={s.sectionLabel}>Plans</Text>
              {plans.map((p) => (
                <TouchableOpacity key={p.id} activeOpacity={0.85} style={[s.card, s.plan]} onPress={() => openPurchase('plan', p)}>
                  <View style={{ flex: 1 }}>
                    <View style={s.planHead}>
                      <Text style={s.planName}>{p.name}</Text>
                      {p.tag ? <View style={s.tag}><Text style={s.tagText}>{p.tag}</Text></View> : null}
                    </View>
                    <Text style={s.planSub}>
                      {p.waives_costs ? 'Unlimited matches & tournaments' : 'Bonus points'}
                      {p.bonus_points > 0 ? ` · +${p.bonus_points} pts` : ''}
                    </Text>
                  </View>
                  <View style={s.planPrice}>
                    <Text style={s.planPriceNum}>{formatPrice(p.price_paise, p.currency)}</Text>
                    <Text style={s.planPricePer}>per {periodLabel(p.period_days)}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </>
          ) : null}

          {packs.length > 0 ? (
            <>
              <Text style={s.sectionLabel}>Buy points</Text>
              <View style={s.packGrid}>
                {packs.map((p) => (
                  <TouchableOpacity key={p.id} activeOpacity={0.85} style={s.pack} onPress={() => openPurchase('pack', p)}>
                    {p.tag ? <View style={[s.tag, s.packTag]}><Text style={s.tagText}>{p.tag}</Text></View> : null}
                    <MaterialCommunityIcons name="circle-multiple" size={20} color={COIN} />
                    <Text style={s.packPts}>{p.points}</Text>
                    <Text style={s.packPtsLbl}>{p.bonus_points > 0 ? `+${p.bonus_points} bonus` : 'points'}</Text>
                    <View style={s.packBuy}><Text style={s.packBuyText}>{formatPrice(p.price_paise, p.currency)}</Text></View>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={{ height: 22 }} />
            </>
          ) : null}

          <Text style={s.sectionLabel}>What points are for</Text>
          <View style={s.card}>
            {COST_ROWS.map((r, i) => (
              <View key={r.label} style={[s.costRow, i < COST_ROWS.length - 1 && s.costRowBorder]}>
                <MaterialCommunityIcons name={r.icon} size={18} color={COLORS.ACCENT} />
                <Text style={s.costLabel}>{r.label}</Text>
                <View style={s.costPill}>
                  {covered || !r.cost ? null : <MaterialCommunityIcons name="circle-multiple" size={12} color={COIN} />}
                  <Text style={s.costPillText}>{covered || !r.cost ? 'Free' : r.cost}</Text>
                </View>
              </View>
            ))}
          </View>

          <Text style={s.sectionLabel}>History</Text>
          {txns.length === 0 ? (
            <View style={s.card}><Text style={s.empty}>No transactions yet.</Text></View>
          ) : (
            <View style={s.card}>
              {txns.map((t, i) => {
                const credit = t.delta > 0;
                const free = t.delta === 0;
                return (
                  <View key={t.id} style={[s.txRow, i < txns.length - 1 && s.costRowBorder]}>
                    <View style={[s.txIcon, { backgroundColor: credit ? 'rgba(41,209,127,0.12)' : 'rgba(255,255,255,0.05)' }]}>
                      <MaterialCommunityIcons
                        name={credit ? 'plus' : free ? 'shield-star-outline' : 'minus'}
                        size={14}
                        color={credit ? COLORS.SUCCESS_LIGHT : COLORS.TEXT_MUTED}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.txLabel}>{REASON_LABEL[t.reason] || 'Points update'}</Text>
                      <Text style={s.txDate}>{formatDay(t.created_at)}</Text>
                    </View>
                    <Text style={[s.txDelta, { color: credit ? COLORS.SUCCESS_LIGHT : COLORS.TEXT_SECONDARY }]}>
                      {free ? 'Plan' : `${credit ? '+' : ''}${t.delta}`}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>
      )}

      <RewardedAdModal
        session={adSession}
        onRewarded={load}
        onClose={() => { setAdSession(null); load(); }}
      />
      <PurchaseSheet
        item={buying}
        provider={wallet?.payments?.provider}
        onPaid={load}
        onClose={() => { setBuying(null); load(); }}
      />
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
    borderWidth: 1, borderColor: COIN_BORDER, marginBottom: 22,
  },
  coin: {
    width: 52, height: 52, borderRadius: 26, backgroundColor: COIN_SOFT,
    alignItems: 'center', justifyContent: 'center', marginBottom: 12,
    borderWidth: 1, borderColor: COIN_BORDER,
  },
  balanceLabel: { fontFamily: FONTS.family, fontSize: 12, fontWeight: '700', color: COLORS.TEXT_MUTED, textTransform: 'uppercase', letterSpacing: 1 },
  balanceNum: { fontFamily: FONTS.family, fontSize: 46, fontWeight: '900', color: COIN, marginTop: 4, fontVariant: ['tabular-nums'] },
  balanceUnit: { fontSize: 18, color: COIN, opacity: 0.7, fontWeight: '800' },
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
  tag: { backgroundColor: 'rgba(30,136,229,0.15)', borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
  tagText: { fontFamily: FONTS.family, fontSize: 9.5, fontWeight: '800', color: COLORS.ACCENT_LIGHT, textTransform: 'uppercase', letterSpacing: 0.5 },
  packTag: { position: 'absolute', top: 8, right: 8 },
  packPts: { fontFamily: FONTS.family, fontSize: 26, fontWeight: '900', color: COLORS.TEXT, marginTop: 6 },
  packPtsLbl: { fontFamily: FONTS.family, fontSize: 10, color: COLORS.TEXT_MUTED, textTransform: 'uppercase', letterSpacing: 1 },
  packBuy: { marginTop: 12, backgroundColor: COIN_SOFT, borderWidth: 1, borderColor: COIN_BORDER, borderRadius: 100, paddingHorizontal: 20, paddingVertical: 7 },
  packBuyText: { fontFamily: FONTS.family, fontSize: 14, fontWeight: '800', color: COIN },

  card: { backgroundColor: COLORS.CARD, borderRadius: 14, borderWidth: 1, borderColor: COLORS.BORDER, marginBottom: 22, overflow: 'hidden' },
  costRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
  costRowBorder: { borderBottomWidth: 1, borderBottomColor: COLORS.BORDER },
  costLabel: { flex: 1, fontFamily: FONTS.family, fontSize: 14.5, color: COLORS.TEXT, fontWeight: '600' },
  costPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COIN_SOFT, borderRadius: 100, paddingHorizontal: 10, paddingVertical: 4 },
  costPillText: { fontFamily: FONTS.family, fontSize: 13, fontWeight: '800', color: COIN, fontVariant: ['tabular-nums'] },

  txRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  txIcon: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  txLabel: { fontFamily: FONTS.family, fontSize: 14, color: COLORS.TEXT, fontWeight: '600' },
  txDate: { fontFamily: FONTS.family, fontSize: 11.5, color: COLORS.TEXT_MUTED, marginTop: 1 },
  txDelta: { fontFamily: FONTS.family, fontSize: 15, fontWeight: '800', fontVariant: ['tabular-nums'] },
  empty: { fontFamily: FONTS.family, fontSize: 13.5, color: COLORS.TEXT_MUTED, padding: 18, textAlign: 'center' },

  errorTitle: { fontFamily: FONTS.family, fontSize: 16, fontWeight: '800', color: COLORS.TEXT, marginTop: 14 },
  errorSub: { fontFamily: FONTS.family, fontSize: 13.5, color: COLORS.TEXT_MUTED, marginTop: 4 },
  retry: { marginTop: 18, backgroundColor: COLORS.ACCENT, borderRadius: 100, paddingHorizontal: 26, paddingVertical: 12 },
  retryText: { fontFamily: FONTS.family, fontSize: 14.5, fontWeight: '800', color: '#FFFFFF' },
  staleBar: {
    flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12,
    backgroundColor: COLORS.WARNING_BG, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8,
  },
  staleText: { fontFamily: FONTS.family, fontSize: 12, color: COLORS.WARNING_LIGHT, fontWeight: '600' },

  planChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12,
    backgroundColor: COIN_SOFT, borderWidth: 1, borderColor: COIN_BORDER, borderRadius: 100,
    paddingHorizontal: 12, paddingVertical: 6,
  },
  planChipText: { fontFamily: FONTS.family, fontSize: 12.5, fontWeight: '700', color: COIN },

  adCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  adIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: COIN_SOFT, alignItems: 'center', justifyContent: 'center' },
  adTitle: { fontFamily: FONTS.family, fontSize: 15, fontWeight: '800', color: COLORS.TEXT },
  adSub: { fontFamily: FONTS.family, fontSize: 12.5, color: COLORS.TEXT_MUTED, marginTop: 2 },
  adBtn: {
    minWidth: 104, minHeight: 44, borderRadius: 100, alignItems: 'center', justifyContent: 'center',
    backgroundColor: COIN_SOFT, borderWidth: 1, borderColor: COIN_BORDER, paddingHorizontal: 14,
  },
  adBtnDisabled: { opacity: 0.5 },
  adBtnText: { fontFamily: FONTS.family, fontSize: 13.5, fontWeight: '800', color: COIN, fontVariant: ['tabular-nums'] },

  plan: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, marginBottom: 10 },
  planHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  planName: { fontFamily: FONTS.family, fontSize: 16, fontWeight: '800', color: COLORS.TEXT },
  planSub: { fontFamily: FONTS.family, fontSize: 12.5, color: COLORS.TEXT_MUTED, marginTop: 4 },
  planPrice: { alignItems: 'flex-end' },
  planPriceNum: { fontFamily: FONTS.family, fontSize: 18, fontWeight: '900', color: COIN },
  planPricePer: { fontFamily: FONTS.family, fontSize: 11, color: COLORS.TEXT_MUTED, marginTop: 1 },
});

export default WalletScreen;
