import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Modal, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, FONTS } from '../../theme';
import { pointsAPI } from '../../services/api';
import { errorDetail } from '../../utils/walletFormat';

/**
 * Plays the rewarded "ad" for a server-issued session and redeems it.
 * While no ad network is configured the server issues demo sessions: a timed
 * sponsored placeholder. The reward is always granted by the server.
 */
const RewardedAdModal = ({ session, onClose, onRewarded }) => {
  const insets = useSafeAreaInsets();
  const [countdown, setCountdown] = useState({ nonce: null, remaining: null });
  const [phase, setPhase] = useState('watching');
  const [error, setError] = useState(null);
  const [reward, setReward] = useState(null);
  const claimedRef = useRef(false);

  useEffect(() => {
    if (!session) return undefined;
    claimedRef.current = false;
    setPhase('watching');
    setError(null);
    setReward(null);
    const endsAt = Date.now() + (session.watch_seconds || 0) * 1000;
    const tick = () => setCountdown({
      nonce: session.nonce,
      remaining: Math.max(Math.ceil((endsAt - Date.now()) / 1000), 0),
    });
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [session]);

  const claim = async () => {
    if (!session || claimedRef.current) return;
    claimedRef.current = true;
    setPhase('claiming');
    setError(null);
    try {
      const res = await pointsAPI.completeAd(session.nonce);
      setReward(res.data);
      setPhase('done');
      onRewarded?.(res.data);
    } catch (e) {
      claimedRef.current = false;
      setError(errorDetail(e, 'Could not add your points. Please try again.'));
      setPhase('failed');
    }
  };

  // The countdown is tagged with its session so a stale 0 from the previous ad
  // can never redeem a new one early.
  const ticking = session && countdown.nonce === session.nonce;
  const remaining = ticking ? countdown.remaining : (session?.watch_seconds || 0);
  const unsupported = session ? session.provider !== 'demo' : false;

  useEffect(() => {
    if (ticking && !unsupported && phase === 'watching' && countdown.remaining === 0) claim();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticking, countdown.remaining, phase, unsupported]);

  if (!session) return null;
  const watching = phase === 'watching';

  return (
    <Modal visible animationType="fade" onRequestClose={() => { if (!watching && phase !== 'claiming') onClose(); }}>
      <View style={[s.container, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 20 }]}>
        <View style={s.topRow}>
          <View style={s.badge}><Text style={s.badgeText}>Sponsored</Text></View>
          {watching && !unsupported ? (
            <View style={s.timer}><Text style={s.timerText}>{remaining}s</Text></View>
          ) : (
            <TouchableOpacity
              style={s.close}
              onPress={onClose}
              disabled={phase === 'claiming'}
              accessibilityLabel="Close"
            >
              <MaterialCommunityIcons name="close" size={20} color={COLORS.TEXT} />
            </TouchableOpacity>
          )}
        </View>

        <View style={s.body}>
          {unsupported ? (
            <>
              <MaterialCommunityIcons name="update" size={54} color={COLORS.ACCENT_LIGHT} />
              <Text style={s.title}>Update the app</Text>
              <Text style={s.sub}>Video ads need the latest version of the app.</Text>
            </>
          ) : phase === 'done' ? (
            <>
              <MaterialCommunityIcons name="check-circle" size={64} color={COLORS.SUCCESS_LIGHT} />
              <Text style={s.title}>+{reward?.points ?? session.reward_points} points</Text>
              <Text style={s.sub}>Your balance is now {reward?.balance} points.</Text>
            </>
          ) : phase === 'failed' ? (
            <>
              <MaterialCommunityIcons name="alert-circle-outline" size={54} color={COLORS.WARNING_LIGHT} />
              <Text style={s.title}>Points not added</Text>
              <Text style={s.sub}>{error}</Text>
            </>
          ) : (
            <>
              <MaterialCommunityIcons name="play-circle-outline" size={72} color={COLORS.ACCENT_LIGHT} />
              <Text style={s.title}>Your ad is playing</Text>
              <Text style={s.sub}>
                {watching
                  ? `Keep this open for ${remaining}s to earn ${session.reward_points} points.`
                  : 'Adding your points…'}
              </Text>
              {phase === 'claiming' ? <ActivityIndicator color={COLORS.ACCENT_LIGHT} style={{ marginTop: 18 }} /> : null}
            </>
          )}
        </View>

        {phase === 'failed' ? (
          <TouchableOpacity style={s.primary} onPress={claim} activeOpacity={0.85}>
            <Text style={s.primaryText}>Try again</Text>
          </TouchableOpacity>
        ) : null}
        {phase === 'done' || unsupported ? (
          <TouchableOpacity style={s.primary} onPress={onClose} activeOpacity={0.85}>
            <Text style={s.primaryText}>Done</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </Modal>
  );
};

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.BG, paddingHorizontal: 20 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  badge: { backgroundColor: COLORS.CARD, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1, borderColor: COLORS.BORDER },
  badgeText: { fontFamily: FONTS.family, fontSize: 11, fontWeight: '800', color: COLORS.TEXT_MUTED, textTransform: 'uppercase', letterSpacing: 1 },
  timer: { minWidth: 48, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.CARD, borderWidth: 1, borderColor: COLORS.BORDER, paddingHorizontal: 10 },
  timerText: { fontFamily: FONTS.family, fontSize: 14, fontWeight: '800', color: COLORS.TEXT, fontVariant: ['tabular-nums'] },
  close: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.CARD, borderWidth: 1, borderColor: COLORS.BORDER },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  title: { fontFamily: FONTS.family, fontSize: 24, fontWeight: '900', color: COLORS.TEXT, marginTop: 18, textAlign: 'center' },
  sub: { fontFamily: FONTS.family, fontSize: 15, color: COLORS.TEXT_MUTED, marginTop: 8, textAlign: 'center', lineHeight: 22 },
  primary: { backgroundColor: COLORS.ACCENT, borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  primaryText: { fontFamily: FONTS.family, fontSize: 16, fontWeight: '800', color: '#FFFFFF' },
});

export default RewardedAdModal;
