import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { InteractionManager } from '../../utils/interactionManager';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { teamsAPI } from '../../services/api';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, FONTS, GRADIENTS } from '../../theme';
import { ui } from '../../styles/shared';
import { initials } from '../../utils/matchFormat';
import EmptyState from '../../components/EmptyState';
import BackButton from '../../components/BackButton';
import Skeleton from '../../components/Skeleton';
import PlayerAvatar from '../../components/PlayerAvatar';
import BottomSheet from '../../components/BottomSheet';
import ConfirmModal from '../../components/ConfirmModal';
import { useToast } from '../../components/Toast';

const TeamDetailScreen = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { teamId } = route.params;
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [menuPlayer, setMenuPlayer] = useState(null);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [removeBusy, setRemoveBusy] = useState(false);

  const load = async () => {
    try {
      const res = await teamsAPI.get(teamId);
      setData(res.data);
    } catch (e) {
      toast.error('Failed to load team');
    } finally {
      setLoading(false);
    }
  };

  const handleRoleUpdate = async (player, updates, successMsg) => {
    try {
      await teamsAPI.updatePlayerRole(teamId, player.player_id, updates);
      toast.success(successMsg);
      load();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to update role');
    }
  };

  const buildMenuActions = (p) => {
    if (!p) return [];
    const actions = [];
    if (!p.is_captain) actions.push({ label: 'Make Captain', icon: 'crown-outline',
      onPress: () => handleRoleUpdate(p, { is_captain: true }, `${p.full_name} is captain`) });
    if (p.is_captain) actions.push({ label: 'Remove Captain', icon: 'crown-remove',
      onPress: () => handleRoleUpdate(p, { is_captain: false }, 'Captain removed') });
    if (!p.is_vice_captain) actions.push({ label: 'Make Vice Captain', icon: 'star-outline',
      onPress: () => handleRoleUpdate(p, { is_vice_captain: true }, `${p.full_name} is vice captain`) });
    if (p.is_vice_captain) actions.push({ label: 'Remove Vice Captain', icon: 'star-off-outline',
      onPress: () => handleRoleUpdate(p, { is_vice_captain: false }, 'Vice captain removed') });
    actions.push({ label: 'Remove from Team', icon: 'account-remove-outline', destructive: true,
      onPress: () => setRemoveTarget(p) });
    return actions;
  };

  const handleRemoveConfirm = async () => {
    if (!removeTarget) return;
    setRemoveBusy(true);
    try {
      await teamsAPI.removePlayer(teamId, removeTarget.player_id);
      toast.success(`${removeTarget.full_name} removed`);
      setRemoveTarget(null);
      load();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to remove player');
    } finally {
      setRemoveBusy(false);
    }
  };

  useFocusEffect(useCallback(() => {
    const task = InteractionManager.runAfterInteractions(() => { load(); });
    return () => task.cancel();
  }, []));

  if (loading) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Skeleton width={40} height={40} borderRadius={20} />
          <Skeleton width={150} height={18} />
          <Skeleton width={40} height={40} borderRadius={20} />
        </View>
        <View style={{ paddingHorizontal: 20 }}>
          <Skeleton width="100%" height={140} borderRadius={16} style={{ marginTop: 8 }} />
          <View style={{ flexDirection: 'row', marginTop: 12, gap: 10 }}>
            <Skeleton width="30%" height={70} borderRadius={16} />
            <Skeleton width="30%" height={70} borderRadius={16} />
            <Skeleton width="30%" height={70} borderRadius={16} />
          </View>
          <Skeleton width={80} height={16} style={{ marginTop: 24, marginBottom: 12 }} />
          {[1,2,3,4,5].map(i => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12, marginBottom: 8 }}>
              <Skeleton width={44} height={44} borderRadius={22} />
              <View style={{ flex: 1 }}>
                <Skeleton width="60%" height={14} />
                <Skeleton width="30%" height={10} style={{ marginTop: 4 }} />
              </View>
              <Skeleton width={20} height={20} borderRadius={4} />
            </View>
          ))}
        </View>
      </View>
    );
  }

  if (!data) {
    return (
      <View style={styles.center}>
        <Text style={{ color: COLORS.TEXT_SECONDARY, fontSize: 15 }}>Team not found</Text>
      </View>
    );
  }

  const team = data.team;
  const players = data.players || [];
  const isOwner = user?.id === team.created_by;
  const played = team.matches_played || 0;
  const wins = team.wins || 0;
  const place = [team.home_ground, team.city].filter(Boolean).join(', ');
  const stats = [
    { label: 'Players', value: players.length },
    { label: 'Matches', value: played },
    { label: 'Won', value: wins },
    { label: 'Win rate', value: played ? `${Math.round((wins / played) * 100)}%` : '-' },
  ];
  const rank = (p) => (p.is_captain ? 0 : p.is_vice_captain ? 1 : 2);
  const squad = [...players].sort((a, b) => rank(a) - rank(b));
  const tagsOf = (p) => [p.is_captain && 'C', p.is_vice_captain && 'VC', p.is_wicket_keeper && 'WK'].filter(Boolean);

  return (
    <View style={[ui.screen, { paddingTop: insets.top }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <LinearGradient colors={GRADIENTS.LIVE_CARD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <View style={ui.between}>
            <BackButton onPress={() => navigation.goBack()} color="#fff" style={styles.heroBtn} />
            {isOwner ? (
              <TouchableOpacity onPress={() => navigation.navigate('CreateTeam', { teamId })} style={styles.heroBtn} activeOpacity={0.7}>
                <MaterialCommunityIcons name="pencil-outline" size={18} color="#fff" />
              </TouchableOpacity>
            ) : null}
          </View>
          <View style={styles.identity}>
            <View style={styles.crest}>
              <Text style={styles.crestText}>{team.short_name || initials(team.name)}</Text>
            </View>
            <View style={styles.identityText}>
              <Text style={styles.name} numberOfLines={2}>{team.name}</Text>
              {place ? <Text style={styles.place} numberOfLines={1}>{place}</Text> : null}
              {team.team_code ? <Text style={styles.code}>ID #{team.team_code}</Text> : null}
            </View>
          </View>
          <View style={styles.stats}>
            {stats.map((st) => (
              <View key={st.label} style={styles.stat}>
                <Text style={styles.statValue}>{st.value}</Text>
                <Text style={styles.statLabel}>{st.label}</Text>
              </View>
            ))}
          </View>
        </LinearGradient>

        <View style={[ui.between, styles.sectionHead]}>
          <Text style={styles.section}>Squad <Text style={styles.count}>{players.length}</Text></Text>
          {isOwner ? (
            <TouchableOpacity onPress={() => navigation.navigate('AddPlayer', { teamId })} style={styles.addBtn} activeOpacity={0.8}>
              <MaterialCommunityIcons name="plus" size={16} color="#fff" />
              <Text style={styles.addText}>Add player</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {squad.length === 0 ? (
          <EmptyState icon="team" title="No players yet" message={isOwner ? 'Add players to build your squad.' : 'This team has not added players.'} />
        ) : (
          <View style={[ui.card, styles.list]}>
            {squad.map((p, i) => (
              <TouchableOpacity
                key={p.player_id}
                style={[styles.row, i > 0 && styles.rowBorder]}
                onPress={() => navigation.navigate('PlayerProfile', { playerId: p.player_id })}
                activeOpacity={0.7}
              >
                <PlayerAvatar player={p} size={44} />
                <View style={styles.rowText}>
                  <View style={styles.nameLine}>
                    <Text style={styles.playerName} numberOfLines={1}>{p.full_name}</Text>
                    {tagsOf(p).map((t) => (
                      <View key={t} style={styles.tag}><Text style={styles.tagText}>{t}</Text></View>
                    ))}
                  </View>
                  <Text style={styles.role} numberOfLines={1}>
                    {[p.role || 'Player', p.jersey_number ? `#${p.jersey_number}` : null].filter(Boolean).join(' · ')}
                  </Text>
                </View>
                {isOwner ? (
                  <TouchableOpacity onPress={() => setMenuPlayer(p)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                    <MaterialCommunityIcons name="dots-vertical" size={20} color={COLORS.TEXT_MUTED} />
                  </TouchableOpacity>
                ) : (
                  <MaterialCommunityIcons name="chevron-right" size={20} color={COLORS.TEXT_MUTED} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      <BottomSheet
        visible={!!menuPlayer}
        onClose={() => setMenuPlayer(null)}
        title={menuPlayer?.full_name}
        actions={buildMenuActions(menuPlayer)}
      />

      <ConfirmModal
        visible={!!removeTarget}
        icon="account-remove-outline"
        title="Remove from team?"
        message={removeTarget ? `${removeTarget.full_name} will no longer appear in this team's squad.` : ''}
        confirmText="Remove"
        cancelText="Keep"
        destructive
        loading={removeBusy}
        onConfirm={handleRemoveConfirm}
        onCancel={() => !removeBusy && setRemoveTarget(null)}
      />
    </View>
  );
};

const white = (size, weight, opacity = 1) => ({ fontFamily: FONTS.family, fontSize: size, fontWeight: weight, color: `rgba(255,255,255,${opacity})` });

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.BG },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.BG },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 14 },
  content: { paddingBottom: 40 },
  hero: { margin: 16, marginBottom: 8, borderRadius: 22, padding: 16 },
  heroBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 0 },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 14 },
  crest: { width: 68, height: 68, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.2)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
  crestText: white(20, '700'),
  identityText: { flex: 1 },
  name: white(22, '700'),
  place: { ...white(13, '500', 0.9), marginTop: 3 },
  code: { ...white(12, '600', 0.8), marginTop: 3, letterSpacing: 0.4 },
  stats: { flexDirection: 'row', gap: 8, marginTop: 16 },
  stat: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.16)' },
  statValue: white(18, '700'),
  statLabel: { ...white(11, '600', 0.85), marginTop: 2 },
  sectionHead: { paddingHorizontal: 16, marginTop: 14, marginBottom: 10 },
  section: { fontFamily: FONTS.family, fontSize: 17, fontWeight: '700', color: COLORS.TEXT },
  count: { fontFamily: FONTS.family, fontSize: 14, fontWeight: '600', color: COLORS.TEXT_MUTED },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.ACCENT, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999 },
  addText: white(13, '700'),
  list: { marginHorizontal: 16, paddingVertical: 2, paddingHorizontal: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  rowBorder: { borderTopWidth: 1, borderTopColor: COLORS.BORDER },
  rowText: { flex: 1 },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  playerName: { fontFamily: FONTS.family, fontSize: 15, fontWeight: '600', color: COLORS.TEXT, flexShrink: 1 },
  role: { fontFamily: FONTS.family, fontSize: 13, fontWeight: '500', color: COLORS.TEXT_MUTED, marginTop: 2, textTransform: 'capitalize' },
  tag: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, backgroundColor: COLORS.ACCENT_SOFT },
  tagText: { fontFamily: FONTS.family, fontSize: 11, fontWeight: '700', color: COLORS.ACCENT },
});

export default TeamDetailScreen;
