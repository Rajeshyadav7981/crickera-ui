import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, GRADIENTS, BANNERS, FONTS } from '../theme';
import { ui } from '../styles/shared';
import { getAvatar } from '../constants/avatars';
import { statusKind, fmtDay, fmtDateRange, fmtMoney, fmtKm, fmtOvers } from '../utils/matchFormat';
import FavoriteButton from './FavoriteButton';
import StatusPill from './StatusPill';

const TYPE_LABEL = { league_knockout: 'League + Knockout', league: 'League', knockout: 'Knockout' };
const ROLE_LABEL = { organized: 'You organise', played: "You're playing", both: 'Organise + play' };
const DIAGONAL = { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } };

const describe = (t) => {
  const kind = statusKind(t.status);
  const preset = getAvatar(t.banner_url);
  const total = t.matches_total || 0;
  const played = t.matches_completed || 0;
  return {
    kind,
    preset,
    image: !preset && t.banner_url ? t.banner_url : null,
    colors: preset?.colors || BANNERS[(t.id || 0) % BANNERS.length],
    icon: preset?.icon || 'trophy-variant',
    place: [t.venue_name || t.venue_city || t.location, fmtKm(t.distance_km)].filter(Boolean).join(' · '),
    dates: fmtDateRange(t.start_date, t.end_date),
    format: t.overs_per_match ? `T${t.overs_per_match}` : null,
    prize: fmtMoney(t.prize_pool),
    total, played,
    pct: total ? Math.min(100, Math.round((played / total) * 100)) : 0,
    pill: kind === 'live' ? 'LIVE' : kind === 'completed' ? 'COMPLETED' : kind === 'draft' ? 'DRAFT' : (fmtDay(t.start_date) || 'UPCOMING').toUpperCase(),
  };
};

const Emblem = ({ d, size }) => (
  <LinearGradient colors={d.colors} {...DIAGONAL} style={[s.emblem, { width: size, height: size, borderRadius: size * 0.3 }]}>
    {d.image ? <Image source={{ uri: d.image }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      : d.preset?.emoji ? <Text style={{ fontSize: size * 0.5 }}>{d.preset.emoji}</Text>
        : <MaterialCommunityIcons name={d.icon} size={size * 0.5} color="#fff" />}
  </LinearGradient>
);

const Progress = ({ pct, onDark }) => (
  <View style={[s.bar, onDark && s.barOnDark]}>
    <View style={[s.barFill, onDark && s.barFillOnDark, { width: `${pct}%` }]} />
  </View>
);

const Tags = ({ t, d }) => {
  const tags = [d.format, TYPE_LABEL[t.tournament_type], d.prize ? `${d.prize} prize` : null, ROLE_LABEL[t.role]].filter(Boolean);
  return tags.length ? (
    <View style={s.tags}>{tags.map((x) => <StatusPill key={x} label={x.toUpperCase()} tone="info" />)}</View>
  ) : null;
};

const Row = ({ t, d }) => (
  <View style={s.row}>
    <Emblem d={d} size={54} />
    <View style={s.rowBody}>
      <View style={s.rowHead}>
        <Text style={[ui.title, s.flex]} numberOfLines={2}>{t.name || 'Untitled tournament'}</Text>
        <StatusPill label={d.pill} tone={d.kind} dot={d.kind === 'live'} />
      </View>
      <Text style={ui.meta} numberOfLines={1}>
        {[d.place, d.kind === 'upcoming' ? null : d.dates, d.total ? `${d.played}/${d.total} matches` : null].filter(Boolean).join(' · ') || t.organizer_name || `#${t.tournament_code}`}
      </Text>
      <Tags t={t} d={d} />
    </View>
  </View>
);

const Tile = ({ t, d }) => (
  <>
    <LinearGradient colors={d.colors} {...DIAGONAL} style={s.banner}>
      {d.image ? <Image source={{ uri: d.image }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
      <StatusPill label={d.pill} tone="glass" dot={d.kind === 'live'} />
      {t.distance_km != null ? <StatusPill label={fmtKm(t.distance_km)} tone="glass" /> : null}
      <View style={s.bannerIcon}><MaterialCommunityIcons name={d.icon} size={20} color={COLORS.ACCENT} /></View>
    </LinearGradient>
    <View style={s.tileBody}>
      <Text style={[ui.title, s.tileTitle]} numberOfLines={2}>{t.name || 'Untitled tournament'}</Text>
      <Text style={ui.meta} numberOfLines={1}>{[t.venue_name || t.location, d.format, d.dates].filter(Boolean).join(' · ') || t.organizer_name}</Text>
      <Progress pct={d.pct} />
      <View style={ui.between}>
        <Text style={ui.meta}>{d.total ? `${d.played} of ${d.total} matches` : 'Fixtures not set'}</Text>
        <Text style={ui.meta}>{d.prize ? `${d.prize} prize` : d.total ? `${d.pct}%` : ''}</Text>
      </View>
    </View>
  </>
);

const Stat = ({ value, label }) => (
  <View style={[s.stat, ui.glass]}>
    <Text style={s.statValue}>{value}</Text>
    <Text style={s.statLabel}>{label}</Text>
  </View>
);

const Hero = ({ t, d, liveMatch, onOpenMatch }) => {
  const batting = liveMatch && (liveMatch.team_b_overs != null ? 'b' : 'a');
  return (
    <LinearGradient colors={GRADIENTS.LIVE_CARD} {...DIAGONAL} style={s.hero}>
      <View style={[ui.between, s.heroHead]}>
        <StatusPill label="LIVE NOW" tone="glass" dot />
        {d.format ? <StatusPill label={d.format} tone="glass" /> : null}
      </View>
      <Text style={s.heroTitle} numberOfLines={2}>{t.name}</Text>
      {d.place || d.dates ? <Text style={[ui.meta, ui.onDarkSoft]} numberOfLines={1}>{[d.place, d.dates].filter(Boolean).join(' · ')}</Text> : null}
      <View style={s.stats}>
        <Stat value={`${d.played}/${d.total}`} label="MATCHES" />
        {t.stages_count ? <Stat value={t.stages_count} label={t.stages_count === 1 ? 'STAGE' : 'STAGES'} /> : null}
        <Stat value={`${d.pct}%`} label="COMPLETE" />
      </View>
      <Progress pct={d.pct} onDark />
      {liveMatch ? (
        <TouchableOpacity activeOpacity={0.85} onPress={onOpenMatch} style={[s.onNow, ui.glass]}>
          <View style={s.flex}>
            <Text style={s.statLabel}>ON NOW{liveMatch.match_number ? ` · MATCH ${liveMatch.match_number}` : ''}</Text>
            <Text style={s.onNowText} numberOfLines={1}>
              {liveMatch[`team_${batting}_name`]} {liveMatch[`team_${batting}_runs`] ?? 0}/{liveMatch[`team_${batting}_wickets`] ?? 0} ({fmtOvers(liveMatch[`team_${batting}_overs`]) || '0.0'})
            </Text>
          </View>
          <View style={s.open}><Text style={s.openText}>Watch</Text></View>
        </TouchableOpacity>
      ) : null}
    </LinearGradient>
  );
};

const TournamentCard = ({ tournament, onPress, style, width, variant, liveMatch, onOpenMatch }) => {
  const t = tournament || {};
  const d = describe(t);
  const kind = variant || (width != null ? 'tile' : 'row');
  const hero = kind === 'hero';
  return (
    <TouchableOpacity activeOpacity={0.88} onPress={onPress} style={[hero ? s.heroWrap : ui.card, kind === 'tile' && s.tile, width != null && { width }, style]}>
      {hero ? <Hero t={t} d={d} liveMatch={liveMatch} onOpenMatch={onOpenMatch} /> : kind === 'tile' ? <Tile t={t} d={d} /> : <Row t={t} d={d} />}
      {hero ? null : <FavoriteButton entityType="tournament" entityId={t.id} onDark={kind === 'tile'} style={kind === 'tile' ? null : s.fav} />}
    </TouchableOpacity>
  );
};

const white = (size, weight, extra) => ({ fontFamily: FONTS.family, fontSize: size, fontWeight: weight, color: '#fff', ...extra });

const s = StyleSheet.create({
  flex: { flex: 1 },
  emblem: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  bar: { height: 6, borderRadius: 3, backgroundColor: COLORS.ACCENT_SOFT, overflow: 'hidden' },
  barOnDark: { backgroundColor: 'rgba(255,255,255,0.24)' },
  barFill: { height: '100%', borderRadius: 3, backgroundColor: COLORS.ACCENT },
  barFillOnDark: { backgroundColor: '#fff' },

  row: { flexDirection: 'row', gap: 12, padding: 12 },
  rowBody: { flex: 1, gap: 4 },
  rowHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingRight: 26 },
  fav: { top: 8, right: 6 },

  tile: { overflow: 'hidden' },
  banner: { height: 74, padding: 10, gap: 6, flexDirection: 'row', alignItems: 'flex-start' },
  bannerIcon: {
    position: 'absolute', right: 12, bottom: -16, width: 40, height: 40, borderRadius: 13,
    backgroundColor: COLORS.CARD, borderWidth: 1, borderColor: COLORS.BORDER, alignItems: 'center', justifyContent: 'center',
  },
  tileBody: { padding: 12, gap: 7 },
  tileTitle: { paddingRight: 46 },

  heroWrap: { borderRadius: 22, overflow: 'hidden', shadowColor: COLORS.ACCENT_DARK, shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.32, shadowRadius: 16, elevation: 8 },
  hero: { padding: 16, gap: 8, borderRadius: 22 },
  heroHead: { marginBottom: 4 },
  heroTitle: white(19, '800', { letterSpacing: -0.2, lineHeight: 24 }),
  stats: { flexDirection: 'row', gap: 8, marginVertical: 6 },
  stat: { flex: 1, alignItems: 'center', borderRadius: 13, paddingVertical: 9 },
  statValue: white(17, '800'),
  statLabel: white(10, '800', { letterSpacing: 0.6, opacity: 0.85 }),
  onNow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 13, padding: 11, marginTop: 4 },
  onNowText: white(13, '700', { marginTop: 2 }),
  open: { backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 13, paddingVertical: 7 },
  openText: { fontFamily: FONTS.family, fontSize: 12, fontWeight: '800', color: '#1565C0' },
});

export default React.memo(TournamentCard);
