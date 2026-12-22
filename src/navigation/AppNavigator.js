import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet, Platform, TouchableOpacity } from 'react-native';
import { enableFreeze } from 'react-native-screens';
import { useAuth } from '../context/AuthContext';
import { useThemeContext } from '../context/ThemeContext';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, GRADIENTS, FONTS } from '../theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { linkingConfig } from '../services/linking';
import { MONETIZATION_ENABLED } from '../utils/features';
import offlineQueue from '../services/offlineQueue';
import { useUpdateCheck } from '../hooks/useUpdateCheck';
import { useRequireAuth } from '../hooks/useRequireAuth';

// Freeze screens not in view to save memory and CPU
enableFreeze(true);

import SplashScreen from '../screens/SplashScreen';
import OfflineBanner from '../components/OfflineBanner';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen';
import { SignInPromptProvider, navigationRef } from '../components/SignInPrompt';
import { ScreenErrorBoundary } from '../components/ErrorBoundary';

import HomeTab from '../screens/tabs/HomeTab';
import TournamentsTab from '../screens/tabs/TournamentsTab';
import CommunityTab from '../screens/tabs/CommunityTab';
import ProfileTab from '../screens/tabs/ProfileTab';

// Wrap tab contents in their own ErrorBoundary so a crash in one tab doesn't
// unmount the entire app; the other tabs keep working and the user can retry.
const withErrorBoundary = (Component) => {
  const Wrapped = (props) => (
    <ScreenErrorBoundary><Component {...props} /></ScreenErrorBoundary>
  );
  Wrapped.displayName = `WithErrorBoundary(${Component.displayName || Component.name || 'Screen'})`;
  return Wrapped;
};

const HomeTabSafe = withErrorBoundary(HomeTab);
const TournamentsTabSafe = withErrorBoundary(TournamentsTab);
const CommunityTabSafe = withErrorBoundary(CommunityTab);
const ProfileTabSafe = withErrorBoundary(ProfileTab);

import CreateTournamentScreen from '../screens/tournament/CreateTournamentScreen';
import TournamentDetailScreen from '../screens/tournament/TournamentDetailScreen';
import CreateTeamScreen from '../screens/team/CreateTeamScreen';
import TeamDetailScreen from '../screens/team/TeamDetailScreen';
import MyTeamsScreen from '../screens/team/MyTeamsScreen';
import AddPlayerScreen from '../screens/team/AddPlayerScreen';
import CreateMatchScreen from '../screens/match/CreateMatchScreen';
import TossScreen from '../screens/match/TossScreen';
import SelectSquadScreen from '../screens/match/SelectSquadScreen';
import SelectOpenersScreen from '../screens/match/SelectOpenersScreen';
import LiveScoringScreen from '../screens/match/LiveScoringScreen';
import ScorecardScreen from '../screens/match/ScorecardScreen';
import MatchDetailScreen from '../screens/match/MatchDetailScreen';
import QuickMatchScreen from '../screens/match/QuickMatchScreen';
import MyMatchesScreen from '../screens/match/MyMatchesScreen';
import MyTournamentsScreen from '../screens/tournament/MyTournamentsScreen';
import FavoritesScreen from '../screens/FavoritesScreen';
import PlayerProfileScreen from '../screens/player/PlayerProfileScreen';
import EditProfileScreen from '../screens/profile/EditProfileScreen';
import UsernameSetupScreen from '../screens/profile/UsernameSetupScreen';
import UserPublicProfileScreen from '../screens/profile/UserPublicProfileScreen';
import FollowersListScreen from '../screens/profile/FollowersListScreen';
import MyStatsScreen from '../screens/profile/MyStatsScreen';
import SettingsScreen from '../screens/profile/SettingsScreen';
import HelpScreen from '../screens/profile/HelpScreen';
import WalletScreen from '../screens/profile/WalletScreen';
import HashtagFeedScreen from '../screens/community/HashtagFeedScreen';
import PointsTableScreen from '../screens/tournament/PointsTableScreen';
import LeaderboardScreen from '../screens/tournament/LeaderboardScreen';
import TournamentSetupScreen from '../screens/tournament/TournamentSetupScreen';
import Icon from '../components/Icon';
import BottomSheet from '../components/BottomSheet';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const tabIconKeys = { Home: 'home', Tournaments: 'tournaments', Community: 'community', Profile: 'profile' };
const tabLabels = { Home: 'Home', Tournaments: 'Tourneys', Community: 'Community', Profile: 'Profile' };

const CREATE_ACTIONS = [
  { label: 'Start a match', icon: 'cricket', screen: 'QuickMatch', auth: 'create a match' },
  { label: 'Create tournament', icon: 'trophy-outline', screen: 'CreateTournament', auth: 'create a tournament' },
  { label: 'New team', icon: 'account-multiple-plus-outline', screen: 'CreateTeam', params: {}, auth: 'create a team' },
];

const TabButton = ({ icon, label, focused, onPress, C }) => (
  <TouchableOpacity onPress={onPress} activeOpacity={0.7} style={ts.tab}>
    <Icon name={icon} size={22} color={focused ? C.ACCENT : C.TEXT_MUTED} active={focused} />
    <Text style={[ts.label, { color: focused ? C.ACCENT : C.TEXT_MUTED }, focused && ts.labelOn]}>{label}</Text>
  </TouchableOpacity>
);

const SimpleTabBar = React.memo(({ state, navigation }) => {
  const insets = useSafeAreaInsets();
  const { colors: C } = useThemeContext();
  const requireAuth = useRequireAuth();
  const [createOpen, setCreateOpen] = useState(false);
  const go = (screen, params, auth) => { if (requireAuth(auth)) navigation.navigate(screen, params); };

  const tabs = state.routes.map((route, index) => (
    <TabButton
      key={route.key}
      icon={tabIconKeys[route.name]}
      label={tabLabels[route.name]}
      focused={state.index === index}
      C={C}
      onPress={() => {
        const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
        if (state.index !== index && !event.defaultPrevented) navigation.navigate(route.name);
      }}
    />
  ));
  const split = Math.ceil(tabs.length / 2);

  return (
    <View style={[ts.bar, { paddingBottom: Platform.OS === 'ios' ? insets.bottom : 8, backgroundColor: C.CARD, borderTopColor: C.BORDER }]}>
      {tabs.slice(0, split)}
      <TouchableOpacity activeOpacity={0.85} onPress={() => setCreateOpen(true)} style={ts.tab} accessibilityLabel="Create">
        <LinearGradient colors={GRADIENTS.PRIMARY_LIGHT} style={[ts.fab, { borderColor: C.CARD }]}>
          <Icon name="plus" size={26} color="#fff" />
        </LinearGradient>
      </TouchableOpacity>
      <TabButton icon="saved" label="Saved" C={C} onPress={() => go('Favorites', undefined, 'view your favourites')} />
      {tabs.slice(split)}
      <BottomSheet
        visible={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create"
        actions={CREATE_ACTIONS.map((a) => ({ label: a.label, icon: a.icon, onPress: () => go(a.screen, a.params, a.auth) }))}
      />
    </View>
  );
});

const ts = StyleSheet.create({
  bar: { flexDirection: 'row', paddingTop: 8, borderTopWidth: 1 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 6 },
  label: { fontFamily: FONTS.family, fontSize: 10, fontWeight: '500', marginTop: 4 },
  labelOn: { fontWeight: '700' },
  fab: {
    width: 54, height: 54, borderRadius: 27, marginTop: -30, borderWidth: 4, alignItems: 'center', justifyContent: 'center',
    shadowColor: COLORS.ACCENT, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 12, elevation: 8,
  },
});

const MainTabs = () => (
  <Tab.Navigator
    tabBar={(props) => <SimpleTabBar {...props} />}
    screenOptions={{
      headerShown: false,
      lazy: true,
      freezeOnBlur: true,
      detachInactiveScreens: true,
    }}
  >
    <Tab.Screen name="Home" component={HomeTabSafe} />
    <Tab.Screen name="Tournaments" component={TournamentsTabSafe} />
    {/* Community/posts tab hidden for now — focusing on cricket. Re-enable later. */}
    {/* <Tab.Screen name="Community" component={CommunityTabSafe} /> */}
    <Tab.Screen name="Profile" component={ProfileTabSafe} />
  </Tab.Navigator>
);

const AppNavigator = () => {
  const { user, loading } = useAuth();
  const { isDark, colors: C } = useThemeContext();
  const insets = useSafeAreaInsets();
  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    offlineQueue.init();
    return () => offlineQueue.destroy();
  }, []);

  // Check for app updates on launch
  useUpdateCheck();

  if (loading || !splashDone) {
    return <SplashScreen onFinish={() => setSplashDone(true)} />;
  }

  return (
    <NavigationContainer ref={navigationRef} key={isDark ? 'dark' : 'light'} linking={linkingConfig} theme={{
      dark: isDark,
      colors: {
        primary: C.ACCENT,
        background: C.BG,
        card: C.CARD,
        text: C.TEXT,
        border: C.BORDER,
        notification: C.ACCENT,
      },
      fonts: {
        regular: FONTS.regular,
        medium: FONTS.medium,
        bold: FONTS.bold,
        heavy: FONTS.heavy,
      },
    }}>
      <SignInPromptProvider>
      <OfflineBanner
        style={{
          position: 'absolute',
          top: insets.top,
          left: 0,
          right: 0,
          zIndex: 9999,
          elevation: 9999,
        }}
      />
      <Stack.Navigator screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        animationDuration: 150,
        gestureEnabled: true,
        gestureDirection: 'horizontal',
        freezeOnBlur: true,
        detachInactiveScreens: true,
      }}>
        {/* Main tabs always available — guest users land here first */}
        <Stack.Screen name="MainTabs" component={MainTabs} options={{ animation: 'fade' }} />
        {/* Auth screens — accessible from anywhere when user triggers a protected action */}
        <Stack.Screen name="Login" component={LoginScreen} options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="Register" component={RegisterScreen} options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} options={{ animation: 'slide_from_right' }} />
        {/* Feature screens — some require auth (gated via useRequireAuth inside the screen) */}
        <Stack.Screen name="CreateTournament" component={CreateTournamentScreen} options={{ animation: 'fade_from_bottom' }} />
        <Stack.Screen name="TournamentSetup" component={TournamentSetupScreen} />
        <Stack.Screen name="TournamentDetail" component={TournamentDetailScreen} />
        <Stack.Screen name="CreateTeam" component={CreateTeamScreen} options={{ animation: 'fade_from_bottom' }} />
        <Stack.Screen name="TeamDetail" component={TeamDetailScreen} />
        <Stack.Screen name="MyTeams" component={MyTeamsScreen} />
        <Stack.Screen name="AddPlayer" component={AddPlayerScreen} options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="CreateMatch" component={CreateMatchScreen} options={{ animation: 'fade_from_bottom' }} />
        <Stack.Screen name="QuickMatch" component={QuickMatchScreen} options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="MyMatches" component={MyMatchesScreen} />
        <Stack.Screen name="MyTournaments" component={MyTournamentsScreen} />
        <Stack.Screen name="Favorites" component={FavoritesScreen} />
        <Stack.Screen name="Toss" component={TossScreen} options={{ animation: 'fade' }} />
        <Stack.Screen name="SelectSquad" component={SelectSquadScreen} />
        <Stack.Screen name="SelectOpeners" component={SelectOpenersScreen} />
        <Stack.Screen name="LiveScoring" component={LiveScoringScreen} options={{ animation: 'fade', animationDuration: 100 }} />
        <Stack.Screen name="Scorecard" component={ScorecardScreen} options={{ animationDuration: 150 }} />
        <Stack.Screen name="MatchDetail" component={MatchDetailScreen} options={{ animationDuration: 150 }} />
        <Stack.Screen name="PlayerProfile" component={PlayerProfileScreen} />
        <Stack.Screen name="EditProfile" component={EditProfileScreen} options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="MyStats" component={MyStatsScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="Help" component={HelpScreen} />
        {MONETIZATION_ENABLED && <Stack.Screen name="Wallet" component={WalletScreen} options={{ animation: 'slide_from_bottom' }} />}
        <Stack.Screen name="UsernameSetup" component={UsernameSetupScreen} options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="UserPublicProfile" component={UserPublicProfileScreen} />
        <Stack.Screen name="FollowersList" component={FollowersListScreen} options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="HashtagFeed" component={HashtagFeedScreen} />
        <Stack.Screen name="PointsTable" component={PointsTableScreen} />
        <Stack.Screen name="Leaderboard" component={LeaderboardScreen} />
      </Stack.Navigator>
      </SignInPromptProvider>
    </NavigationContainer>
  );
};

export default AppNavigator;
