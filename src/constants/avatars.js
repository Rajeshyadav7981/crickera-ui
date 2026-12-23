// Preset avatars — chosen instead of uploading images to backend storage.
// A user's profile photo (and a tournament's logo) is stored as a short KEY
// string (e.g. "avatar:b3" / "tav:2") in the same field that used to hold an
// uploaded image URL. Nothing is uploaded; the app renders these locally.
//
// Profile avatars are illustrated half-body portraits in assets/avatars;
// tournament logos use cricket-themed MaterialCommunityIcons glyphs.
//
// Keys are intentionally STABLE so any profile already saved with a key keeps
// working — only what the key renders may change. Never rename a key.

const img = {
  m1: require('../../assets/avatars/m1.png'), m2: require('../../assets/avatars/m2.png'),
  m3: require('../../assets/avatars/m3.png'), m4: require('../../assets/avatars/m4.png'),
  m5: require('../../assets/avatars/m5.png'), w1: require('../../assets/avatars/w1.png'),
  w2: require('../../assets/avatars/w2.png'), w3: require('../../assets/avatars/w3.png'),
  w4: require('../../assets/avatars/w4.png'), w5: require('../../assets/avatars/w5.png'),
};
const person = (key, image, colors) => ({ key, image, colors });

export const PROFILE_AVATARS = [
  person('avatar:b1', img.m1, ['#7CC4FF', '#1E88E5']),
  person('avatar:b2', img.m2, ['#FFD98A', '#F59E0B']),
  person('avatar:b4', img.m3, ['#9BE7C4', '#10B981']),
  person('avatar:b5', img.m4, ['#FFB4A2', '#EF4444']),
  person('avatar:b3', img.m5, ['#C9B6FF', '#7C3AED']),
  person('avatar:g2', img.w1, ['#FFB8D9', '#EC4899']),
  person('avatar:g1', img.w2, ['#A5F3FC', '#06B6D4']),
  person('avatar:g4', img.w3, ['#FED7AA', '#F97316']),
  person('avatar:g5', img.w4, ['#BBF7D0', '#22C55E']),
  person('avatar:g3', img.w5, ['#BFDBFE', '#3B82F6']),
];

const RETIRED_AVATARS = { 'avatar:b6': 'avatar:b1', 'avatar:b7': 'avatar:b3', 'avatar:b8': 'avatar:b2', 'avatar:b9': 'avatar:b5' };

// 6 cricket-themed tournament logo presets (vector icons), blue/black gradients.
export const TOURNAMENT_AVATARS = [
  { key: 'tav:1', icon: 'trophy',      colors: ['#42A5F5', '#0D47A1'], image: null },
  { key: 'tav:2', icon: 'cricket',     colors: ['#1E88E5', '#0A1628'], image: null },
  { key: 'tav:3', icon: 'medal',       colors: ['#2196F3', '#1565C0'], image: null },
  { key: 'tav:4', icon: 'target',      colors: ['#3B82F6', '#1E3A8A'], image: null },
  { key: 'tav:5', icon: 'fire',        colors: ['#38BDF8', '#075985'], image: null },
  { key: 'tav:6', icon: 'star-circle', colors: ['#5B8DEF', '#0F172A'], image: null },
];

const _byKey = {};
[...PROFILE_AVATARS, ...TOURNAMENT_AVATARS].forEach((a) => { _byKey[a.key] = a; });
Object.entries(RETIRED_AVATARS).forEach(([old, now]) => { _byKey[old] = _byKey[now]; });

// True for any preset-avatar key (profile or tournament).
export const isAvatarKey = (v) =>
  typeof v === 'string' && (v.startsWith('avatar:') || v.startsWith('tav:'));

// Resolve a stored key to its avatar entry, or null if it's not a preset key.
export const getAvatar = (key) => (isAvatarKey(key) ? _byKey[key] || null : null);
