import { useEffect, useState } from 'react';
import {
  StyleSheet,
  View,
} from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import * as SplashScreen from 'expo-splash-screen';
import { useSession } from '@/providers/session-provider';
import { THEME } from '@/lib/theme';

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

/** @param {{ children: import('react').ReactNode }} props */
export default function StartupSplash({ children }) {
  const { loading } = useSession();
  const [complete, setComplete] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [laidOut, setLaidOut] = useState(false);
  const [imageState, setImageState] = useState('loading');
  const reduceMotion = useReducedMotion();
  const skipMotion = reduceMotion || imageState === 'error';
  const dismissed = complete || (revealed && !loading && skipMotion);
  const opacity = useSharedValue(1);
  const reveal = useSharedValue(0);
  const overlayStyle = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  const logoStyle = useAnimatedStyle(() => ({
    opacity: reveal.get(),
    transform: reduceMotion ? [] : [
      { translateY: (1 - reveal.get()) * 8 - (1 - opacity.get()) * 4 },
      { scale: 0.94 + reveal.get() * 0.06 + (1 - opacity.get()) * 0.02 },
    ],
  }));

  useEffect(() => {
    if (dismissed) return;
    const hideTimer = setTimeout(() => {
      setLaidOut(true);
      setImageState((current) => (current === 'loading' ? 'error' : current));
    }, 2500);
    const dismissTimer = setTimeout(() => {
      SplashScreen.hideAsync().catch(() => {});
      setComplete(true);
    }, 6000);
    return () => {
      clearTimeout(hideTimer);
      clearTimeout(dismissTimer);
    };
  }, [dismissed]);

  useEffect(() => {
    if (dismissed || !laidOut || imageState === 'loading') return;

    let cancelled = false;
    function finishReveal() {
      if (!cancelled) setRevealed(true);
    }

    async function start() {
      try {
        await SplashScreen.hideAsync();
      } catch (error) {
        console.warn('Could not hide the native splash screen.', error);
      }
      if (cancelled) return;
      if (skipMotion) {
        reveal.set(1);
        finishReveal();
        return;
      }

      reveal.set(withTiming(1, {
        duration: 520,
        easing: EASE_OUT,
        reduceMotion: ReduceMotion.System,
      }, (finished) => {
        if (finished) scheduleOnRN(finishReveal);
      }));
    }

    start();
    return () => {
      cancelled = true;
      cancelAnimation(reveal);
    };
  }, [dismissed, imageState, laidOut, reveal, skipMotion]);

  useEffect(() => {
    if (dismissed || !revealed || loading) return;

    let cancelled = false;
    function finish() {
      if (!cancelled) setComplete(true);
    }
    opacity.set(withTiming(0, {
      duration: 260,
      easing: EASE_OUT,
      reduceMotion: ReduceMotion.System,
    }, (finished) => {
      if (finished) scheduleOnRN(finish);
    }));
    return () => {
      cancelled = true;
      cancelAnimation(opacity);
    };
  }, [dismissed, loading, opacity, revealed]);

  return (
    <View style={styles.container}>
      <View
        style={styles.container}
        onLayout={() => setLaidOut(true)}
        pointerEvents={dismissed ? 'auto' : 'none'}
        accessibilityElementsHidden={!dismissed}
        importantForAccessibility={dismissed ? 'auto' : 'no-hide-descendants'}
        aria-hidden={!dismissed}
      >
        {children}
      </View>
      {!dismissed && (
        <Animated.View
          style={[styles.overlay, overlayStyle]}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          aria-hidden
        >
          <Animated.Image
            source={require('../../assets/logo/logo-with-name-transparent.png')}
            style={[styles.logo, logoStyle]}
            resizeMode="contain"
            fadeDuration={0}
            onLoad={() => setImageState('ready')}
            onError={() => setImageState('error')}
          />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.background },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: THEME.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: '75%',
    maxWidth: 240,
    aspectRatio: 1585 / 992,
  },
});
