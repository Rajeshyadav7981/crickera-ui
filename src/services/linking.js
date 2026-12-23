import { Platform } from 'react-native';
import * as Linking from 'expo-linking';
import { MONETIZATION_ENABLED } from '../utils/features';

const prefix = Linking.createURL('/');

/**
 * Base URL for shareable web links.
 * Hits backend /share/* which attempts to open the app via Android App Links /
 * intent URI, or falls back to a download page.
 *
 * Set EXPO_PUBLIC_SHARE_BASE_URL in EAS build env to override. The default
 * points at production so a release build never ships a LAN IP in share links.
 */
const PRODUCTION_SHARE_BASE = 'https://crixone.in';
const SHARE_BASE = process.env.EXPO_PUBLIC_SHARE_BASE_URL || PRODUCTION_SHARE_BASE;

export const linkingConfig = {
  prefixes: [
    prefix,
    'crixone://',
    // Also handle web URLs from share links (so the app intercepts them when installed)
    `${SHARE_BASE}/share`,
  ],
  config: {
    initialRouteName: 'MainTabs',
    screens: {
      MainTabs: {
        screens: {
          Home: 'home',
          Tournaments: 'tournaments',
          Community: 'community',
          Profile: 'profile',
        },
      },
      Login: 'login',
      Register: 'register',
      MatchDetail: {
        // Matches both crixone://match/:matchId AND https://server/share/match/:matchId
        path: 'match/:matchId',
        parse: { matchId: Number },
      },
      LiveScoring: {
        path: 'match/:matchId/live',
        parse: { matchId: Number },
      },
      Scorecard: {
        path: 'match/:matchId/scorecard',
        parse: { matchId: Number },
      },
      TournamentDetail: {
        path: 'tournament/:tournamentId',
        parse: { tournamentId: Number },
      },
      TeamDetail: {
        path: 'team/:teamId',
        parse: { teamId: Number },
      },
      PlayerProfile: {
        path: 'player/:playerId',
        parse: { playerId: Number },
      },
      ...(MONETIZATION_ENABLED ? { Wallet: 'wallet' } : {}),
    },
  },
};

// ─── Shareable web links (hit backend /share/* with HTML fallback) ────────────
// These are the URLs you put in Share.share() — they work for everyone:
//   - App installed: Android App Links open the app directly
//   - App not installed: Browser shows a branded download page

const LINK_BASE = Platform.OS === 'web' && !process.env.EXPO_PUBLIC_SHARE_BASE_URL && typeof window !== 'undefined'
  ? window.location.origin
  : `${SHARE_BASE}/share`;

const slug = (text) => String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '').replace(/^vs$/, '');
const named = (kind, { code, title } = {}) =>
  (code && LINK_BASE.endsWith('/share') ? `${SHARE_BASE}/${kind}/${[slug(title), code].filter(Boolean).join('-')}` : null);

export const getMatchLink = (matchId, info) => named('m', info) || `${LINK_BASE}/match/${matchId}`;
export const getScorecardLink = (matchId, info) => {
  const link = named('m', info);
  return link ? `${link}/scorecard` : `${LINK_BASE}/match/${matchId}/scorecard`;
};
export const getTournamentLink = (tournamentId, info) => named('t', info) || `${LINK_BASE}/tournament/${tournamentId}`;
