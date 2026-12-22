import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, GRADIENTS, FONTS } from '../theme';
import { ui } from '../styles/shared';
import { statusKind, fmtRelativeDay, fmtOvers, fmtKm, formatLabel, matchTitle, liveLine, resultLine } from '../utils/matchFormat';
import FavoriteButton from './FavoriteButton';
import StatusPill from './StatusPill';
import TeamCrest from './TeamCrest';

const TeamRow = ({ name, color, runs, wickets, overs, dim, live }) => (
  <View style={s.teamRow}>
    <TeamCrest name={name} color={color} glass={live} />
    <Text style={[ui.body, s.teamName, live && ui.onDark, dim && (live ? ui.onDarkSoft : ui.dim)]} numberOfLines={1}>{name || 'TBD'}</Text>
    {runs != null ? (
      <Text style={[ui.score, live && s.liveScore, dim && (live ? ui.onDarkSoft : ui.dim)]}>
        {runs}/{wickets ?? 0}
        {overs != null ? <Text style={[ui.scoreSub, live && ui.onDarkSoft]}>  {fmtOvers(overs)}</Text> : null}
      </Text>
    ) : live ? <Text style={[ui.meta, ui.onDarkSoft]}>Yet to bat</Text> : null}
  </View>
);

const upcomingLabel = (m) => [fmtRelativeDay(m.match_date), m.time_slot].filter(Boolean).join(' · ').toUpperCase() || 'UPCOMING';

const MatchCard = ({ match, onPress, style, width }) => {
  const m = match || {};
  const kind = statusKind(m.status);
  const live = kind === 'live';
  const done = kind === 'completed';
  const head = [matchTitle(m), formatLabel(m), m.match_code ? `#${m.match_code}` : null].filter(Boolean).join(' · ');
  const place = [m.venue_name, fmtKm(m.distance_km), done ? fmtRelativeDay(m.match_date) : null].filter(Boolean).join(' · ');
  const toss = !done && m.toss_winner_id
    ? `${m.toss_winner_name || (m.toss_winner_id === m.team_a_id ? m.team_a_name : m.team_b_name) || 'Team'} chose to ${m.toss_decision || 'bat'}`
    : null;
  const footer = live ? liveLine(m) : resultLine(m) || toss;
  const dimA = live ? m.team_a_runs == null : done && m.winner_id === m.team_b_id;
  const dimB = live ? m.team_b_runs == null : done && m.winner_id === m.team_a_id;
  const Shell = live ? LinearGradient : View;
  const shellProps = live ? { colors: GRADIENTS.LIVE_CARD, start: { x: 0, y: 0 }, end: { x: 1, y: 1 } } : {};

  return (
    <TouchableOpacity activeOpacity={0.88} onPress={onPress} style={[live ? s.liveWrap : ui.card, width != null && { width }, style]}>
      <Shell {...shellProps} style={s.inner}>
        <FavoriteButton entityType="match" entityId={m.id} onDark={live} />
        <View style={s.head}>
          <Text style={[ui.meta, s.headText, live && ui.onDarkSoft]} numberOfLines={1}>{head || 'Match'}</Text>
          <StatusPill
            label={live ? 'LIVE' : done ? 'COMPLETED' : upcomingLabel(m)}
            tone={live ? 'glass' : done ? 'completed' : 'upcoming'}
            dot={live}
          />
        </View>
        <TeamRow name={m.team_a_name} color={m.team_a_color} runs={m.team_a_runs} wickets={m.team_a_wickets} overs={m.team_a_overs} dim={dimA} live={live} />
        <TeamRow name={m.team_b_name} color={m.team_b_color || COLORS.ACCENT_DARK} runs={m.team_b_runs} wickets={m.team_b_wickets} overs={m.team_b_overs} dim={dimB} live={live} />
        {footer || place ? (
          <View style={[s.foot, live && s.liveFoot]}>
            <Text style={[live ? s.liveFootText : footer ? s.result : ui.meta, s.footText]} numberOfLines={1}>{footer || place}</Text>
            {live ? <View style={s.watch}><Text style={s.watchText}>Watch</Text></View>
              : footer && place ? <Text style={[ui.meta, s.place]} numberOfLines={1}>{place}</Text> : null}
          </View>
        ) : null}
      </Shell>
    </TouchableOpacity>
  );
};

const s = StyleSheet.create({
  liveWrap: { borderRadius: 18, overflow: 'hidden', shadowColor: COLORS.ACCENT_DARK, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 14, elevation: 6 },
  inner: { padding: 14, gap: 8, borderRadius: 16 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 30 },
  headText: { flex: 1 },
  teamRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  teamName: { flex: 1 },
  liveScore: { fontSize: 19, color: '#fff' },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2, paddingTop: 9, borderTopWidth: 1, borderTopColor: COLORS.BORDER },
  liveFoot: { borderTopColor: 'rgba(255,255,255,0.22)' },
  footText: { flex: 1 },
  result: { fontFamily: FONTS.family, fontSize: 12, fontWeight: '700', color: COLORS.ACCENT_LIGHT },
  liveFootText: { fontFamily: FONTS.family, fontSize: 12, fontWeight: '700', color: '#fff' },
  place: { maxWidth: '45%' },
  watch: { backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  watchText: { fontFamily: FONTS.family, fontSize: 11.5, fontWeight: '800', color: '#1565C0' },
});

export default React.memo(MatchCard);
