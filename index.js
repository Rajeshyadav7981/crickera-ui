import React, { useEffect, useState } from 'react';
import { registerRootComponent } from 'expo';
import * as SplashScreen from 'expo-splash-screen';
import { loadTheme } from './src/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

const Root = () => {
  const [App, setApp] = useState(null);
  useEffect(() => { loadTheme().then(() => setApp(() => require('./App').default)); }, []);
  return App ? <App /> : null;
};

registerRootComponent(Root);
