import '../../global.css';

import { useEffect } from 'react';
import { PortalHost } from '@rn-primitives/portal';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { ThemeProvider } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import StartupSplash from '@/components/StartupSplash';
import { NAV_THEME } from '@/lib/theme';
import { AppState } from 'react-native';
import { supabase } from '@/lib/supabase';
import SessionProvider from '@/providers/session-provider';

SplashScreen.preventAutoHideAsync().catch((error) => {
  console.warn('Could not hold the native splash screen.', error);
});
SplashScreen.setOptions({ duration: 0, fade: false });

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    'Geist-Regular': require('../../assets/fonts/Geist-Regular.ttf'),
    'Geist-Medium': require('../../assets/fonts/Geist-Medium.ttf'),
    'Geist-SemiBold': require('../../assets/fonts/Geist-SemiBold.ttf'),
    'Geist-Bold': require('../../assets/fonts/Geist-Bold.ttf'),
  });

  useEffect(() => {
    if (fontError) console.warn('Could not load Geist. Using system fonts.', fontError);
  }, [fontError]);

  useEffect(() => {
    const timer = setTimeout(() => {
      SplashScreen.hideAsync().catch(() => {});
    }, 5000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    function updateRefresh(state) {
      if (state === 'active') {
        supabase.auth.startAutoRefresh();
      } else {
        supabase.auth.stopAutoRefresh();
      }
    }

    updateRefresh(AppState.currentState);
    const subscription = AppState.addEventListener('change', updateRefresh);
    return () => {
      subscription.remove();
      supabase.auth.stopAutoRefresh();
    };
  }, []);

  return (
    <ThemeProvider value={NAV_THEME}>
      <StatusBar style="dark" />
      <SessionProvider>
        {!fontsLoaded && !fontError ? null : (
          <StartupSplash>
            <Stack screenOptions={{ headerShown: false }} />
            <PortalHost />
          </StartupSplash>
        )}
      </SessionProvider>
    </ThemeProvider>
  );
}
