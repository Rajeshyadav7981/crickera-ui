import { Alert } from 'react-native';

// True when the server rejected an action for lack of points (HTTP 402).
export const isInsufficientPoints = (e) => e?.response?.status === 402;

// Shows a "not enough points" prompt that routes the user to the Wallet to top up.
export const promptTopUp = (navigation, detail) => {
  Alert.alert(
    'Not enough points',
    detail || "You don't have enough points for this. Get more points to continue.",
    [
      { text: 'Not now', style: 'cancel' },
      { text: 'Get Points', onPress: () => navigation?.navigate('Wallet') },
    ],
  );
};
