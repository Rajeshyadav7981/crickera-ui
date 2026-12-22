import React, { createContext, useContext, useMemo } from 'react';
import { DevSettings, Platform } from 'react-native';
import { COLORS, GRADIENTS, getThemeMode, saveTheme } from '../theme';

const reloadApp = () => {
  if (Platform.OS === 'web') { window.location.reload(); return true; }
  if (__DEV__) { DevSettings.reload(); return true; }
  return false;
};

const ThemeContext = createContext({ isDark: true, mode: 'dark', colors: COLORS, gradients: GRADIENTS, setTheme: async () => true });

export const useThemeContext = () => useContext(ThemeContext);

export const ThemeProvider = ({ children }) => {
  const value = useMemo(() => {
    const mode = getThemeMode();
    return {
      mode,
      isDark: mode === 'dark',
      colors: COLORS,
      gradients: GRADIENTS,
      setTheme: async (next) => {
        if (next === mode) return true;
        await saveTheme(next);
        return reloadApp();
      },
    };
  }, []);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};
