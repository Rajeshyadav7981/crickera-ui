import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { tournamentsAPI, matchesAPI } from '../../services/api';
import { useRequireAuth } from '../../hooks/useRequireAuth';
import { useLocation } from '../../hooks/useLocation';
import { usePagedList } from '../../hooks/usePagedList';
import { COLORS, FONTS } from '../../theme';
import { ui } from '../../styles/shared';
import { isLiveStatus } from '../../utils/matchFormat';
import Icon from '../../components/Icon';
import MatchCard from '../../components/MatchCard';
import TournamentCard from '../../components/TournamentCard';
import SearchBar from '../../components/SearchBar';
import FilterChips from '../../components/FilterChips';
import SegmentedTabs from '../../components/SegmentedTabs';
import SectionHeader from '../../components/SectionHeader';
import EmptyState from '../../components/EmptyState';
import { MatchCardSkeleton, ListSkeleton } from '../../components/Skeleton';

const STALE_MS = 60000;
const NEAR_RADIUS_KM = 50;

const TABS = [{ key: 'tournaments', label: 'Tournaments' }, { key: 'matches', label: 'Matches' }];
const SEARCH_MODES = [{ key: 'name', label: 'Name' }, { key: 'id', label: 'ID' }];
const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'near', label: 'Near me', icon: 'map-marker-outline' },
  { key: 'live', label: 'Live', dot: true },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'completed', label: 'Completed' },
];

const NAME_FIELDS = ['name', 'team_a_name', 'team_b_name', 'location', 'venue_name', 'organizer_name'];

const KINDS = {
  tournaments: {
    api: tournamentsAPI,
    code: 'tournament_code',
    status: { live: 'in_progress', upcoming: 'upcoming', completed: 'completed' },
    placeholder: { name: 'Name, village or organiser', id: 'Tournament ID, e.g. TO0M8HC' },
    empty: { icon: 'trophy', title: 'No tournaments found' },
  },
  matches: {
    api: matchesAPI,
    code: 'match_code',
    status: { live: 'live', upcoming: 'upcoming', completed: 'completed' },
    placeholder: { name: 'Team or match name', id: 'Match ID, e.g. M83CMOU' },
    empty: { icon: 'cricket', title: 'No matches found' },
  },
};

const useDebounced = (value, ms = 400) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
};

const ListPane = ({ kind, active, filter, onFilter, stamp, header, renderCard, getLocation, onCreate }) => {
  const cfg = KINDS[kind];
  const [search, setSearch] = useState('');
  const [mode, setMode] = useState('name');
  const [locationOff, setLocationOff] = useState(false);
  const query = useDebounced(search.trim());
  const everActive = useRef(active);
  everActive.current = everActive.current || active;

  const fetchPage = useCallback(async (offset, limit) => {
    const q = query.replace(/^#/, '').toLowerCase();
    const has = (x, fields) => fields.some((f) => (x[f] || '').toLowerCase().includes(q));
    const narrow = (list, fields) => (q ? list.filter((x) => has(x, fields)) : list);
    if (filter === 'near') {
      if (offset > 0) return [];
      const coords = await getLocation();
      setLocationOff(!coords);
      if (!coords) return [];
      const res = await cfg.api.nearby(coords.latitude, coords.longitude, NEAR_RADIUS_KM);
      return narrow(res.data || [], mode === 'id' ? [cfg.code] : NAME_FIELDS);
    }
    const params = { limit, offset };
    if (cfg.status[filter]) params.status = cfg.status[filter];
    if (q) params.search = q;
    const res = await cfg.api.list(params);
    return mode === 'id' ? narrow(res.data || [], [cfg.code]) : res.data || [];
  }, [cfg, filter, query, mode, getLocation]);

  const list = usePagedList(fetchPage, [filter, query, mode, stamp], { enabled: everActive.current });
  const plain = filter === 'all' && !query;
  const items = useMemo(() => (plain && header ? list.items.filter((x) => !header.hideIds.includes(x.id)) : list.items), [list.items, plain, header]);
  const renderItem = useCallback(({ item }) => <View style={s.item}>{renderCard(item)}</View>, [renderCard]);
  const keyExtractor = useCallback((item) => String(item.id), []);

  const empty = locationOff && filter === 'near'
    ? <EmptyState icon="location" title="Location is off" message="Allow location access to see what is being played near you." actionLabel="Try again" onAction={list.refresh} />
    : <EmptyState icon={cfg.empty.icon} title={cfg.empty.title} message={query ? 'Try a different search' : 'Nothing here yet'} actionLabel={onCreate ? 'Create tournament' : undefined} onAction={onCreate} />;

  return (
    <View style={[s.pane, !active && s.hidden]}>
      <SearchBar
        value={search}
        onChangeText={setSearch}
        placeholder={cfg.placeholder[mode]}
        autoCapitalize={mode === 'id' ? 'characters' : 'none'}
        style={s.search}
        right={<SegmentedTabs compact options={SEARCH_MODES} value={mode} onChange={setMode} />}
      />
      <FilterChips options={FILTERS} value={filter} onChange={onFilter} style={s.filters} />
      {list.loading ? <ListSkeleton count={3} Card={MatchCardSkeleton} /> : (
        <FlashList
          data={items}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          ListHeaderComponent={plain ? header?.node : null}
          ListEmptyComponent={empty}
          ListFooterComponent={list.loadingMore ? <ActivityIndicator style={s.footer} color={COLORS.ACCENT} /> : <View style={s.footer} />}
          onEndReached={list.loadMore}
          onEndReachedThreshold={0.3}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={list.refresh} tintColor={COLORS.ACCENT} colors={[COLORS.ACCENT]} />}
        />
      )}
    </View>
  );
};

const TournamentsTab = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const route = useRoute();
  const requireAuth = useRequireAuth();
  const { user } = useAuth();
  const { location, requestLocation } = useLocation(true);
  const [tab, setTab] = useState('tournaments');
  const [filters, setFilters] = useState({ tournaments: 'all', matches: 'all' });
  const [stamp, setStamp] = useState(0);
  const [live, setLive] = useState({ tournaments: [], matches: [] });
  const lastFetchRef = useRef(0);
  const locationRef = useRef(location);
  locationRef.current = location;

  const getLocation = useCallback(async () => locationRef.current || requestLocation(), [requestLocation]);
  const setFilter = useCallback((kind, value) => setFilters((f) => ({ ...f, [kind]: value })), []);
  const createTournament = useCallback(() => { if (requireAuth('create a tournament')) navigation.navigate('CreateTournament'); }, [navigation, requireAuth]);
  const openTournament = useCallback((t) => navigation.navigate('TournamentDetail', { tournamentId: t.id }), [navigation]);
  const openMatch = useCallback((m) => {
    const scoring = isLiveStatus(m.status) && user?.id && m.created_by === user.id;
    navigation.navigate(scoring ? 'LiveScoring' : 'MatchDetail', { matchId: m.id });
  }, [navigation, user?.id]);

  useEffect(() => {
    const { tab: nextTab, filter } = route.params || {};
    if (!KINDS[nextTab]) return;
    setTab(nextTab);
    if (filter) setFilter(nextTab, filter);
    navigation.setParams({ tab: undefined, filter: undefined });
  }, [route.params, navigation, setFilter]);

  useFocusEffect(useCallback(() => {
    if (Date.now() - lastFetchRef.current < STALE_MS) return;
    if (lastFetchRef.current) setStamp((n) => n + 1);
    lastFetchRef.current = Date.now();
    Promise.all([
      tournamentsAPI.list({ status: 'in_progress', limit: 5 }).catch(() => ({ data: [] })),
      matchesAPI.list({ status: 'live', limit: 20 }).catch(() => ({ data: [] })),
    ]).then(([t, m]) => setLive({ tournaments: t.data || [], matches: m.data || [] }));
  }, []));

  const hero = live.tournaments[0];
  const heroMatch = hero && live.matches.find((m) => m.tournament_id === hero.id);
  const tournamentHeader = useMemo(() => (hero ? {
    hideIds: [hero.id],
    node: (
      <TournamentCard
        variant="hero"
        tournament={hero}
        liveMatch={heroMatch}
        style={s.hero}
        onPress={() => openTournament(hero)}
        onOpenMatch={() => openMatch(heroMatch)}
      />
    ),
  } : null), [hero, heroMatch, openTournament, openMatch]);

  const matchHeader = useMemo(() => (live.matches.length ? {
    hideIds: live.matches.map((m) => m.id),
    node: (
      <View style={s.liveStrip}>
        <SectionHeader title="Live now" live style={s.liveTitle} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={ui.hScroll}>
          {live.matches.map((m) => <MatchCard key={m.id} match={m} width={300} onPress={() => openMatch(m)} />)}
        </ScrollView>
        <SectionHeader title="All matches" style={s.liveTitle} />
      </View>
    ),
  } : null), [live.matches, openMatch]);

  const renderTournament = useCallback((t) => <TournamentCard tournament={t} onPress={() => openTournament(t)} />, [openTournament]);
  const renderMatch = useCallback((m) => <MatchCard match={m} onPress={() => openMatch(m)} />, [openMatch]);

  return (
    <View style={[ui.screen, { paddingTop: insets.top }]}>
      <View style={[ui.between, s.header]}>
        <Text style={ui.h1}>Tourneys</Text>
        <TouchableOpacity style={s.createBtn} activeOpacity={0.8} onPress={createTournament}>
          <Icon name="plus" size={16} color="#fff" />
          <Text style={s.createText}>Create</Text>
        </TouchableOpacity>
      </View>
      <SegmentedTabs options={TABS} value={tab} onChange={setTab} style={s.tabs} />
      <ListPane
        kind="tournaments" active={tab === 'tournaments'} stamp={stamp} getLocation={getLocation}
        filter={filters.tournaments} onFilter={(v) => setFilter('tournaments', v)}
        header={tournamentHeader} renderCard={renderTournament} onCreate={createTournament}
      />
      <ListPane
        kind="matches" active={tab === 'matches'} stamp={stamp} getLocation={getLocation}
        filter={filters.matches} onFilter={(v) => setFilter('matches', v)}
        header={matchHeader} renderCard={renderMatch}
      />
    </View>
  );
};

const s = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12 },
  createBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.ACCENT, borderRadius: 999, paddingLeft: 10, paddingRight: 14, paddingVertical: 8,
    shadowColor: COLORS.ACCENT, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 4,
  },
  createText: { fontFamily: FONTS.family, fontSize: 12.5, fontWeight: '800', color: '#fff' },
  tabs: { marginHorizontal: 16, marginBottom: 12 },
  pane: { flex: 1 },
  hidden: { display: 'none' },
  search: { marginHorizontal: 16, marginBottom: 10, paddingRight: 6 },
  filters: { marginBottom: 12 },
  item: { paddingHorizontal: 16, paddingBottom: 10 },
  hero: { marginHorizontal: 16, marginBottom: 14 },
  liveStrip: { marginBottom: 4 },
  liveTitle: { paddingTop: 2 },
  footer: { height: 30, marginVertical: 10 },
});

export default TournamentsTab;
