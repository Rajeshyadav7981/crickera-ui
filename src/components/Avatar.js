import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS } from '../theme';
import api from '../services/api';
import { getAvatar } from '../constants/avatars';

/**
 * Universal Avatar component with cricket-themed fallbacks:
 *   1. Profile image (if URL provided and loads)
 *   2. Initials on colored gradient background
 *   3. Cricket-themed default icon (bat for players, shield for teams)
 */
const Avatar = ({
  uri,
  name,
  size = 44,
  color = COLORS.ACCENT,
  showRing = false,
  style,
  type = 'user', // 'user' | 'team' | 'player'
}) => {
  const [imgError, setImgError] = useState(false);

  // Preset avatar key (e.g. "avatar:b3") — render the emoji/image on a themed
  // gradient circle instead of treating it as an uploaded image URL.
  const preset = getAvatar(uri);

  // Accept absolute URLs verbatim; treat anything else as a backend-relative
  // path (e.g. `/uploads/profiles/42_abc.jpg`) and prepend the API base URL.
  const imageUri = (uri && !preset)
    ? (uri.startsWith('http') ? uri : `${api.defaults.baseURL}${uri.startsWith('/') ? '' : '/'}${uri}`)
    : null;

  const hasImage = imageUri && !imgError;

  const initials = name
    ? name.split(' ').filter(Boolean).map(w => w[0]).join('').substring(0, 2).toUpperCase()
    : '';

  const ringSize = showRing ? size + 6 : size;
  const innerSize = showRing ? size - 2 : size;
  const fontSize = Math.max(10, Math.round(size * 0.38));
  const iconSize = Math.max(16, Math.round(size * 0.5));

  const defaultIcon = type === 'team' ? 'shield-half-full' : type === 'player' ? 'cricket' : 'account';

  const safeColor = (typeof color === 'string' && /^#[0-9A-Fa-f]{6}$/.test(color)) ? color : COLORS.ACCENT;
  const gradientColors = [safeColor + 'CC', safeColor + '88'];
  const darkGradient = [COLORS.SURFACE_LIGHT, COLORS.SURFACE];

  const renderContent = () => {
    // Preset avatar — emoji (or future branded image) on a themed gradient.
    if (preset) {
      return (
        <LinearGradient
          colors={preset.colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.initialsWrap, { width: innerSize, height: innerSize, borderRadius: innerSize / 2 }]}
        >
          {preset.image ? (
            <Image
              source={preset.image}
              style={{ width: innerSize, height: innerSize, borderRadius: innerSize / 2 }}
              contentFit="cover"
            />
          ) : preset.emoji ? (
            <Text style={{ fontSize: Math.round(innerSize * 0.55) }}>{preset.emoji}</Text>
          ) : (
            <MaterialCommunityIcons name={preset.icon} size={Math.round(innerSize * 0.52)} color="#fff" />
          )}
        </LinearGradient>
      );
    }

    if (hasImage) {
      return (
        <Image
          source={{ uri: imageUri }}
          style={{ width: innerSize, height: innerSize, borderRadius: innerSize / 2 }}
          cachePolicy="memory-disk"
          contentFit="cover"
          transition={200}
          recyclingKey={imageUri}
          onError={() => setImgError(true)}
        />
      );
    }

    if (initials) {
      return (
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.initialsWrap,
            { width: innerSize, height: innerSize, borderRadius: innerSize / 2 },
          ]}
        >
          <Text style={[styles.initialsText, { fontSize, color: '#fff' }]}>{initials}</Text>
        </LinearGradient>
      );
    }

    // Cricket-themed default
    return (
      <LinearGradient
        colors={darkGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.defaultWrap,
          { width: innerSize, height: innerSize, borderRadius: innerSize / 2 },
        ]}
      >
        <MaterialCommunityIcons name={defaultIcon} size={iconSize} color={COLORS.TEXT_MUTED} />
      </LinearGradient>
    );
  };

  if (showRing) {
    return (
      <View style={[
        styles.ring,
        {
          width: ringSize, height: ringSize, borderRadius: ringSize / 2,
          borderColor: color, borderWidth: 2,
        },
        style,
      ]}>
        {renderContent()}
      </View>
    );
  }

  return (
    <View style={[{ width: size, height: size }, style]}>
      {renderContent()}
    </View>
  );
};

const styles = StyleSheet.create({
  ring: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 2,
  },
  initialsWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialsText: {
    fontWeight: '900',
    letterSpacing: 0.5,
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  defaultWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default React.memo(Avatar);
