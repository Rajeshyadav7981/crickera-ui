import { Platform, Share } from 'react-native';

export const shareContent = async ({ message, url }) => {
  if (Platform.OS !== 'web') {
    await Share.share({ message, url });
    return 'shared';
  }
  const text = message || url;
  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      await navigator.share({ text });
      return 'shared';
    } catch (e) {
      if (e?.name === 'AbortError') return 'dismissed';
    }
  }
  await navigator.clipboard.writeText(text);
  return 'copied';
};
