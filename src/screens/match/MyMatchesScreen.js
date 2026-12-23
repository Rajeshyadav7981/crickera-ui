import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, RefreshControl } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { useAuthGate } from '../../hooks/useRequireAuth';
import { usePagedList } from '../../hooks/usePagedList';
import { matchesAPI } from '../../services/api';
import { COLORS } from '../../theme';
import { ui } from '../../styles/shared';
import BackButton from '../../components/BackButton';
import SearchBar from '../../components/SearchBar';
import FilterChips from '../../components/FilterChips';
import MatchCard from '../../components/MatchCard';
import EmptyState from '../../components/EmptyState';
import { MatchCardSkeleton, ListSkeleton } from '../../components/Skeleton';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'live', label: 'Live', dot: true },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'completed', label: 'Completed' },
];

const MyMatchesScreen = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  useAuthGate('view your matches');
  const { user } = useAuth();
  const played = route?.params?.mode === 'played';
  const [filter, setFilter] = useState(route?.params?.status || 'all');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 350);
    return () => clearTimeout(timer);
  }, [search]);

  const list = usePagedList(async (offset, limit) => {
    const params = { for_user: user?.id, role: played ? 'played' : 'organized', limit, offset };
    if (filter !== 'all') params.status = filter;
    if (query) params.search = query;
    return (await matchesAPI.list(params)).data;
  }, [filter, query, played, user?.id], { enabled: !!user?.id });

  return (
    <View style={[ui.screen, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <BackButton onPress={() => navigation.goBack()} />
        <Text style={[ui.title, s.title]}>{played ? 'Matches played' : 'My matches'}</Text>
        <View style={s.spacer} />
      </View>
      <View style={s.search}>
        <SearchBar value={search} onChangeText={setSearch} onClear={() => setSearch('')} placeholder="Team name or match ID" />
      </View>
      <FilterChips options={FILTERS} value={filter} onChange={setFilter} style={s.chips} />
      {list.loading ? (
        <View style={s.list}><ListSkeleton count={4} Card={MatchCardSkeleton} /></View>
      ) : (
        <FlashList
          data={list.items}
          keyExtractor={(m) => String(m.id)}
          renderItem={({ item }) => (
            <MatchCard match={item} style={s.card} onPress={() => navigation.navigate('MatchDetail', { matchId: item.id })} />
          )}
          estimatedItemSize={150}
          contentContainerStyle={s.list}
          onEndReached={list.loadMore}
          onEndReachedThreshold={0.4}
          refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={list.refresh} tintColor={COLORS.ACCENT} />}
          ListFooterComponent={list.loadingMore ? <ActivityIndicator color={COLORS.ACCENT} style={s.more} /> : null}
          ListEmptyComponent={
            <EmptyState
              icon="cricket"
              title="No matches found"
              message={query ? 'Try a different name or ID.' : filter === 'all' ? 'Matches you create or play will appear here.' : `No ${filter} matches.`}
            />
          }
        />
      )}
    </View>
  );
};

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10 },
  title: { flex: 1, textAlign: 'center' },
  spacer: { width: 40 },
  search: { paddingHorizontal: 16, marginBottom: 10 },
  chips: { marginBottom: 10 },
  list: { paddingHorizontal: 16, paddingBottom: 40 },
  card: { marginBottom: 12 },
  more: { paddingVertical: 16 },
});

export default MyMatchesScreen;
