import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput,
  RefreshControl, ActivityIndicator, Keyboard,
} from 'react-native';
import { InteractionManager } from '../../utils/interactionManager';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../context/AuthContext';
import { useThemeContext } from '../../context/ThemeContext';
import { matchesAPI, tournamentsAPI, teamsAPI } from '../../services/api';
import offlineCache from '../../services/offlineCache';
import { useLocation } from '../../hooks/useLocation';
import { useUserSearch, useRecentSearches } from '../../hooks/useUsers';
import { useRequireAuth } from '../../hooks/useRequireAuth';
import { COLORS, GRADIENTS, FONTS } from '../../theme';
import { ui } from '../../styles/shared';
import { statusKind } from '../../utils/matchFormat';
import { getDataVersion } from '../../utils/dataVersion';
import Icon from '../../components/Icon';
import Avatar from '../../components/Avatar';
import PointsPill from '../../components/PointsPill';
import AdSlot from '../../components/AdSlot';
import ConfirmModal from '../../components/ConfirmModal';
import MatchCard from '../../components/MatchCard';
import TournamentCard from '../../components/TournamentCard';
import TeamCrest from '../../components/TeamCrest';
import SectionHeader from '../../components/SectionHeader';
import FilterChips from '../../components/FilterChips';

const REFRESH_INTERVAL = 60000;
const LIVE_POLL = 15000;
const MATCH_PREVIEW = 4;

const QUICK_ACTIONS = [
  { icon: 'cricket', label: 'Start match', nav: 'QuickMatch', auth: 'create a match', primary: true },
  { icon: 'trophy', label: 'Tournament', nav: 'CreateTournament', auth: 'create a tournament' },
  { icon: 'team', label: 'New team', nav: 'CreateTeam', params: {}, auth: 'create a team' },
  { icon: 'heart', label: 'Favourites', nav: 'Favorites', auth: 'view your favourites' },
];

const MATCH_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'live', label: 'Live', dot: true },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'completed', label: 'Completed' },
];

const LOCATION_COPY = {
  services: ['Location Services are off', 'Turn on Location Services in your device settings to discover nearby matches and tournaments.'],
  gps: ["Couldn't get your location", "We couldn't read your location. Make sure Location is on and try again."],
  permission: ['Enable location', 'Allow location access so we can show nearby matches and tournaments around you.'],
};

const greetingNow = () => {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return { text: 'Good morning', icon: 'sun' };
  if (h >= 12 && h < 17) return { text: 'Good afternoon', icon: 'sunCloud' };
  if (h >= 17 && h < 21) return { text: 'Good evening', icon: 'sunset' };
  return { text: 'Good night', icon: 'moon' };
};

const bucket = (t) => ({ live: 0, upcoming: 1, draft: 1, completed: 2 }[statusKind(t.status)]);
const sortNearby = (list) => list.slice().sort((a, b) => bucket(a) - bucket(b)
  || (bucket(a) === 2 ? new Date(b.start_date || 0) - new Date(a.start_date || 0) : (a.distance_km || 0) - (b.distance_km || 0))).slice(0, 10);

const Carousel = ({ children }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={ui.hScroll}>{children}</ScrollView>
);

const UserRow = ({ user, onPress }) => (
  <TouchableOpacity style={s.searchRow} activeOpacity={0.7} onPress={onPress}>
    <Avatar uri={user.profile} name={user.full_name} size={40} color={COLORS.ACCENT} />
    <View style={{ flex: 1 }}>
      <Text style={ui.body}>{user.full_name}</Text>
      {user.username ? <Text style={ui.meta}>@{user.username}</Text> : null}
    </View>
    <Icon name="forward" size={16} color={COLORS.TEXT_MUTED} />
  </TouchableOpacity>
);

const HomeTab = () => {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { isDark, setTheme } = useThemeContext();
  const navigation = useNavigation();
  const requireAuth = useRequireAuth();
  const { location: userLocation, permissionDenied, denialReason, requestLocation, refreshLocation, openLocationSettings } = useLocation(true);
  const [locModalOpen, setLocModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [liveMatches, setLiveMatches] = useState([]);
  const [myMatches, setMyMatches] = useState([]);
  const [myTournaments, setMyTournaments] = useState([]);
  const [myTeams, setMyTeams] = useState([]);
  const [nearbyTournaments, setNearbyTournaments] = useState([]);
  const [matchFilter, setMatchFilter] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const { recent: recentSearches, addRecent, clearRecent } = useRecentSearches();
  const { data: searchResults = [], isLoading: searchLoading } = useUserSearch(debouncedQuery);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(searchInput.trim()), 250);
    return () => clearTimeout(t);
  }, [searchInput]);

  const openMatch = useCallback((m) => navigation.navigate('MatchDetail', { matchId: m.id }), [navigation]);
  const openTournament = useCallback((t) => navigation.navigate('TournamentDetail', { tournamentId: t.id }), [navigation]);
  const openUser = useCallback((u) => (u.player_id
    ? navigation.navigate('PlayerProfile', { playerId: u.player_id })
    : navigation.navigate('UserPublicProfile', { username: u.username || u.full_name })), [navigation]);
  const openAction = useCallback((a) => { if (requireAuth(a.auth)) navigation.navigate(a.nav, a.params); }, [navigation, requireAuth]);

  const clearSearch = useCallback(() => {
    setSearchInput('');
    setDebouncedQuery('');
    setSearchFocused(false);
    Keyboard.dismiss();
  }, []);

  const handleEnableLocation = useCallback(async () => {
    if (!(await requestLocation())) setLocModalOpen(true);
  }, [requestLocation]);

  const fetchNearby = useCallback(async (coords) => {
    if (!coords) return;
    const res = await tournamentsAPI.nearby(coords.latitude, coords.longitude, 50, 20).catch(() => ({ data: [] }));
    setNearbyTournaments(sortNearby(res.data || []));
  }, []);

  const lastFetchRef = useRef(0);
  const firstLoadRef = useRef(true);
  const seenVersionRef = useRef(getDataVersion());

  const fetchData = useCallback(async (force = false) => {
    const cacheKey = `home_${user?.id}`;
    if (firstLoadRef.current && user?.id) {
      const cached = await offlineCache.getStale(cacheKey);
      if (cached) {
        setMyMatches(cached.matches || []);
        setMyTournaments(cached.tournaments || []);
        setMyTeams(cached.teams || []);
        setLoading(false);
      }
    }
    firstLoadRef.current = false;
    const now = Date.now();
    if (!force && lastFetchRef.current && now - lastFetchRef.current < REFRESH_INTERVAL) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    const empty = { data: [] };
    const mine = (api) => (user?.id ? api.list({ created_by: user.id, limit: 20 }).catch(() => empty) : empty);
    try {
      const [liveRes, matchesRes, tourRes, teamsRes] = await Promise.all([
        matchesAPI.list({ status: 'live', limit: 10 }).catch(() => empty),
        mine(matchesAPI), mine(tournamentsAPI), mine(teamsAPI),
      ]);
      const matches = matchesRes.data || [], tournaments = tourRes.data || [], teams = teamsRes.data || [];
      setLiveMatches(liveRes.data || []);
      setMyMatches(matches);
      setMyTournaments(tournaments);
      setMyTeams(teams);
      lastFetchRef.current = now;
      if (user?.id) await offlineCache.set(cacheKey, { matches, tournaments, teams });
    } catch {} finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id]);

  useEffect(() => { fetchNearby(userLocation); }, [userLocation, fetchNearby]);

  const prevUserIdRef = useRef(user?.id);
  useEffect(() => {
    if (prevUserIdRef.current === user?.id) return;
    prevUserIdRef.current = user?.id;
    firstLoadRef.current = true;
    setLoading(true);
    fetchData(true);
  }, [user?.id, fetchData]);

  const hasLive = liveMatches.length > 0 || myMatches.some((m) => statusKind(m.status) === 'live');
  const hasLiveRef = useRef(hasLive);
  hasLiveRef.current = hasLive;

  useFocusEffect(useCallback(() => {
    const task = InteractionManager.runAfterInteractions(() => {
      refreshLocation();
      const changed = seenVersionRef.current !== getDataVersion();
      seenVersionRef.current = getDataVersion();
      fetchData(changed || hasLiveRef.current);
    });
    return () => { task.cancel(); setSearchInput(''); setDebouncedQuery(''); setSearchFocused(false); };
  }, [fetchData, refreshLocation]));

  useFocusEffect(useCallback(() => {
    if (!hasLive) return undefined;
    const id = setInterval(() => fetchData(true), LIVE_POLL);
    return () => clearInterval(id);
  }, [hasLive, fetchData]));

  const onRefresh = useCallback(() => { setRefreshing(true); refreshLocation(); fetchData(true); }, [fetchData, refreshLocation]);

  const greeting = useMemo(greetingNow, []);
  const matchFilters = useMemo(() => MATCH_FILTERS.map((f) => ({
    ...f, count: f.key === 'all' ? null : myMatches.filter((m) => statusKind(m.status) === f.key).length,
  })), [myMatches]);
  const shownMatches = useMemo(
    () => myMatches.filter((m) => matchFilter === 'all' || statusKind(m.status) === matchFilter).slice(0, MATCH_PREVIEW),
    [myMatches, matchFilter],
  );
  const [locTitle, locMessage] = LOCATION_COPY[denialReason] || LOCATION_COPY.permission;
  const nothingYet = !liveMatches.length && !myMatches.length && !myTeams.length && !myTournaments.length && !nearbyTournaments.length;

  if (loading) {
    return (
      <View style={[ui.screen, s.center, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={COLORS.ACCENT} />
      </View>
    );
  }

  return (
    <View style={[ui.screen, { paddingTop: insets.top }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.ACCENT]} tintColor={COLORS.ACCENT} />}
      >
        <View style={[ui.between, s.header]}>
          <View style={{ flex: 1 }}>
            <Text style={ui.meta}>{greeting.text} <Icon name={greeting.icon} size={13} color={COLORS.ACCENT} /></Text>
            <Text style={ui.h1} numberOfLines={1}>{user?.first_name || 'Welcome'}</Text>
          </View>
          <View style={[ui.row, { gap: 10 }]}>
            {user ? <PointsPill compact /> : null}
            <TouchableOpacity style={s.iconBtn} activeOpacity={0.7} onPress={() => setTheme(isDark ? 'light' : 'dark')} accessibilityLabel="Switch theme">
              <Icon name={isDark ? 'sun' : 'moon'} size={19} color={COLORS.ACCENT} />
            </TouchableOpacity>
            <TouchableOpacity activeOpacity={0.7} onPress={() => navigation.navigate('Profile')}>
              <Avatar uri={user?.profile} name={user?.full_name || user?.first_name} size={42} color={COLORS.ACCENT} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={[ui.card, s.search, searchFocused && s.searchFocused]}>
          <Icon name="search" size={18} color={searchFocused ? COLORS.ACCENT : COLORS.TEXT_MUTED} />
          <TextInput
            style={s.searchInput}
            placeholder="Search players"
            placeholderTextColor={COLORS.TEXT_HINT}
            value={searchInput}
            onChangeText={setSearchInput}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => { if (!searchInput) setSearchFocused(false); }}
            returnKeyType="search"
          />
          {searchInput.length > 0 && (
            <TouchableOpacity onPress={clearSearch} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Icon name="close" size={16} color={COLORS.TEXT_MUTED} />
            </TouchableOpacity>
          )}
        </View>

        {debouncedQuery.length > 0 ? (
          <View style={[ui.card, s.results]}>
            {searchLoading && !searchResults.length ? <ActivityIndicator style={s.resultsPad} color={COLORS.ACCENT} />
              : !searchResults.length ? <Text style={[ui.meta, s.resultsPad]}>No players found</Text>
                : searchResults.map((u) => <UserRow key={u.id} user={u} onPress={() => { addRecent(u); clearSearch(); openUser(u); }} />)}
          </View>
        ) : searchFocused && recentSearches.length > 0 ? (
          <View style={[ui.card, s.results]}>
            <View style={[ui.between, s.searchRow]}>
              <Text style={ui.body}>Recent</Text>
              <TouchableOpacity onPress={clearRecent}><Text style={ui.link}>Clear all</Text></TouchableOpacity>
            </View>
            {recentSearches.map((u) => <UserRow key={u.id} user={u} onPress={() => { clearSearch(); openUser(u); }} />)}
          </View>
        ) : null}

        {liveMatches.length > 0 && (
          <>
            <SectionHeader title="Live now" live onSeeAll={() => navigation.navigate('Tournaments', { tab: 'matches', filter: 'live' })} />
            <Carousel>
              {liveMatches.map((m) => <MatchCard key={m.id} match={m} width={300} onPress={() => openMatch(m)} />)}
            </Carousel>
          </>
        )}

        <View style={s.quickRow}>
          {QUICK_ACTIONS.map((a) => (
            <TouchableOpacity key={a.nav} style={[ui.card, s.quickBtn]} activeOpacity={0.75} onPress={() => openAction(a)}>
              <LinearGradient colors={a.primary ? GRADIENTS.PRIMARY_LIGHT : [COLORS.ACCENT_SOFT, COLORS.ACCENT_SOFT]} style={s.quickIcon}>
                <Icon name={a.icon} size={21} color={a.primary ? '#fff' : COLORS.ACCENT} />
              </LinearGradient>
              <Text style={s.quickLabel} numberOfLines={1}>{a.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {permissionDenied && (
          <TouchableOpacity style={s.locBanner} activeOpacity={0.8} onPress={handleEnableLocation}>
            <Icon name="location" size={20} color={COLORS.ACCENT} />
            <View style={{ flex: 1 }}>
              <Text style={[ui.body, { color: COLORS.ACCENT }]}>Enable location</Text>
              <Text style={ui.meta}>Find matches and tournaments near you</Text>
            </View>
            <Icon name="forward" size={20} color={COLORS.ACCENT} />
          </TouchableOpacity>
        )}
        <ConfirmModal
          visible={locModalOpen && permissionDenied}
          icon={denialReason === 'services' ? 'crosshairs-off' : 'map-marker-alert-outline'}
          title={locTitle}
          message={locMessage}
          confirmText="Open Settings"
          cancelText="Not now"
          onConfirm={() => { setLocModalOpen(false); openLocationSettings(); }}
          onCancel={() => setLocModalOpen(false)}
        />

        {myMatches.length > 0 && (
          <>
            <SectionHeader title="Your matches" onSeeAll={() => navigation.navigate('MyMatches')} />
            <FilterChips options={matchFilters} value={matchFilter} onChange={setMatchFilter} />
            <View style={s.list}>
              {shownMatches.map((m) => <MatchCard key={m.id} match={m} onPress={() => openMatch(m)} />)}
              {!shownMatches.length ? <Text style={[ui.meta, s.resultsPad]}>No {matchFilter} matches</Text> : null}
            </View>
          </>
        )}

        {nearbyTournaments.length > 0 && (
          <>
            <SectionHeader title="Tournaments near you" onSeeAll={() => navigation.navigate('Tournaments', { tab: 'tournaments', filter: 'near' })} />
            <Carousel>
              {nearbyTournaments.map((t) => <TournamentCard key={t.id} tournament={t} width={236} onPress={() => openTournament(t)} />)}
            </Carousel>
          </>
        )}

        {myTournaments.length > 0 && (
          <>
            <SectionHeader title="Your tournaments" onSeeAll={() => navigation.navigate('MyTournaments')} />
            <Carousel>
              {myTournaments.map((t) => <TournamentCard key={t.id} tournament={t} width={236} onPress={() => openTournament(t)} />)}
            </Carousel>
          </>
        )}

        {myTeams.length > 0 && (
          <>
            <SectionHeader title="Your teams" onSeeAll={() => navigation.navigate('MyTeams')} />
            <Carousel>
              {myTeams.map((t) => (
                <TouchableOpacity key={t.id} style={[ui.card, s.teamCard]} activeOpacity={0.75} onPress={() => navigation.navigate('TeamDetail', { teamId: t.id })}>
                  <TeamCrest name={t.name} label={t.short_name} color={t.color} size={42} />
                  <Text style={[ui.meta, s.teamName]} numberOfLines={2}>{t.name}</Text>
                </TouchableOpacity>
              ))}
            </Carousel>
          </>
        )}

        {nothingYet && (
          <View style={s.empty}>
            <Icon name="cricket" size={52} color={COLORS.TEXT_MUTED} />
            <Text style={[ui.h1, s.emptyTitle]}>Welcome to CRIXONE</Text>
            <Text style={[ui.meta, s.emptyText]}>Start a match, create a team or set up a tournament with the buttons above.</Text>
          </View>
        )}

        <AdSlot placement="home" />
        <View style={{ height: 30 }} />
      </ScrollView>
    </View>
  );
};

const s = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  header: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 14, gap: 12 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.ACCENT_SOFT, alignItems: 'center', justifyContent: 'center' },

  search: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 16, paddingHorizontal: 14, height: 46, borderRadius: 14 },
  searchFocused: { borderColor: COLORS.ACCENT },
  searchInput: { fontFamily: FONTS.family, flex: 1, fontSize: 15, color: COLORS.TEXT, padding: 0 },
  results: { marginHorizontal: 16, marginTop: 10, overflow: 'hidden' },
  resultsPad: { padding: 18, textAlign: 'center' },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: COLORS.BORDER },

  quickRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginTop: 18 },
  quickBtn: { flex: 1, alignItems: 'center', paddingVertical: 12, paddingHorizontal: 2, gap: 7 },
  quickIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  quickLabel: { fontFamily: FONTS.family, fontSize: 11, fontWeight: '700', color: COLORS.TEXT },

  locBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 16, marginTop: 14, padding: 14,
    backgroundColor: COLORS.ACCENT_SOFT, borderRadius: 14, borderWidth: 1, borderColor: COLORS.ACCENT_SOFT_BORDER,
  },
  list: { paddingHorizontal: 16, paddingTop: 12, gap: 10 },
  teamCard: { width: 100, alignItems: 'center', padding: 12, gap: 8 },
  teamName: { color: COLORS.TEXT, textAlign: 'center' },
  empty: { alignItems: 'center', paddingVertical: 50, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 20, marginTop: 14 },
  emptyText: { fontSize: 14, textAlign: 'center', lineHeight: 20, marginTop: 8 },
});

export default HomeTab;
