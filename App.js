import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { QueryClientProvider } from '@tanstack/react-query';
import { initHaptics } from './src/utils/haptics';
import queryClient from './src/hooks/useQueryClient';
import { ThemeProvider, useThemeContext } from './src/context/ThemeContext';
import { COLORS } from './src/theme';
import { AuthProvider } from './src/context/AuthContext';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { ToastProvider } from './src/components/Toast';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import NetworkBar from './src/components/NetworkBar';
import AppNavigator from './src/navigation/AppNavigator';

SplashScreen.preventAutoHideAsync().catch(() => {});

if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.textContent = 'html,body{background:' + COLORS.BG + ';overscroll-behavior:none}html,body,#root{height:100dvh}input,textarea,select{outline:none}';
  document.head.appendChild(style);
  const theme = document.querySelector('meta[name="theme-color"]') || document.head.appendChild(Object.assign(document.createElement('meta'), { name: 'theme-color' }));
  theme.content = COLORS.BG;
}

const StatusBarWithTheme = () => {
  const { isDark } = useThemeContext();
  return <StatusBar style={isDark ? 'light' : 'dark'} />;
};

export default function App() {
  // Load the saved haptics on/off preference once so scoring feedback respects it.
  useEffect(() => { initHaptics(); }, []);

  const appContent = (
    <ErrorBoundary>
      <SafeAreaProvider>
        <ThemeProvider>
          <QueryClientProvider client={queryClient}>
            <AuthProvider>
              <ToastProvider>
                <StatusBarWithTheme />
                <NetworkBar />
                <AppNavigator />
              </ToastProvider>
            </AuthProvider>
          </QueryClientProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );

  if (Platform.OS === 'web') {
    return (
      <View style={styles.webWrapper}>
        <View style={styles.mobileFrame}>
          {appContent}
        </View>
      </View>
    );
  }

  return appContent;
}

const styles = StyleSheet.create({
  webWrapper: {
    flex: 1,
    backgroundColor: COLORS.BG,
  },
  mobileFrame: {
    flex: 1,
    width: '100%',
    backgroundColor: COLORS.BG,
    overflow: 'hidden',
  },
});
