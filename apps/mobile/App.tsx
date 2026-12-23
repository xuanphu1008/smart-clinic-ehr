import { BeVietnamPro_400Regular, BeVietnamPro_500Medium, BeVietnamPro_600SemiBold } from '@expo-google-fonts/be-vietnam-pro';
import { Lora_600SemiBold } from '@expo-google-fonts/lora';
import type { CurrentUser } from '@smart-clinic/shared';
import { useFonts } from 'expo-font';
import * as Haptics from 'expo-haptics';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useReducer, useRef, useState } from 'react';
import { AccessibilityInfo, Keyboard, KeyboardAvoidingView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { restore } from './src/auth/actions';
import { Book } from './src/book/Book';
import { nextPhase, type Phase } from './src/book/phase';
import { useTilt } from './src/book/useTilt';
import { HomeScreen } from './src/home/HomeScreen';
import { supabase } from './src/lib/supabase';
import { colors, fonts, motion } from './src/theme';
import { CheckEmailSlip } from './src/tag/CheckEmailSlip';
import { LoginForm } from './src/tag/LoginForm';
import { CoverTag } from './src/tag/CoverTag';
import { RegisterForm } from './src/tag/RegisterForm';
import { Sheet } from './src/tag/Sheet';
import { useBack } from './src/tag/useBack';

const WIDTH_SHARE = 0.79;
const ASPECT = 0.72;
const RESERVED_HEIGHT = 240;
const CLASP_MS = 180;
const FLIP_DELAY_MS = 120;
const FLIP_MS = 650;
const FADE_MS = 200;
const TICK_MS = 240;

const TAG_PHASES: Phase[] = ['choices', 'login', 'register', 'checkEmail'];

function tap() {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export default function App() {
  const [loaded] = useFonts({ BeVietnamPro_400Regular, BeVietnamPro_500Medium, BeVietnamPro_600SemiBold, Lora_600SemiBold });
  const [phase, dispatch] = useReducer(nextPhase, 'booting');
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [notice, setNotice] = useState('');
  const [shakes, setShakes] = useState(0);
  const [stage, setStage] = useState({ y: 0, height: 0 });
  const [screen, setScreen] = useState({ width: 0, height: 0 });
  const stamp = useRef<ReturnType<typeof setTimeout>>(undefined);
  const window = useWindowDimensions();
  const reduced = useReducedMotion();
  const tilt = useTilt();
  const flip = useSharedValue(0);
  const unlock = useSharedValue(0);
  const recede = useSharedValue(0);
  const width = Math.min(window.width * WIDTH_SHARE, (window.height - RESERVED_HEIGHT) * ASPECT);
  const height = width / ASPECT;
  const tagged = TAG_PHASES.includes(phase);
  const expanded = tagged && phase !== 'choices';
  const signedIn = phase === 'unlocking' || phase === 'open' || phase === 'closing';

  const bookStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 - recede.value * 0.06 }] }));
  const veilStyle = useAnimatedStyle(() => ({ opacity: recede.value * 0.65 }));

  useEffect(() => {
    recede.value = withTiming(expanded ? 1 : 0, { duration: reduced ? 0 : 420, easing: Easing.bezier(...motion.curve) });
  }, [expanded, reduced, recede]);

  function admit(next: CurrentUser) {
    setNotice('');
    setUser(next);
    Keyboard.dismiss();
    stamp.current = setTimeout(() => dispatch('signedIn'), TICK_MS);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }

  useEffect(() => {
    restore().then((result) => {
      if (result && 'user' in result) {
        setUser(result.user);
        dispatch('signedIn');
        return;
      }
      setNotice(result?.message ?? '');
      dispatch('noSession');
    });
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') dispatch('logout');
    });
    return () => {
      data.subscription.unsubscribe();
      clearTimeout(stamp.current);
    };
  }, []);

  function dismiss() {
    Keyboard.dismiss();
    dispatch('dismiss');
  }

  useBack(expanded, dismiss);

  useEffect(() => {
    const fade = { duration: FADE_MS, reduceMotion: ReduceMotion.Never };
    const claspConfig = { duration: CLASP_MS, easing: Easing.out(Easing.cubic) };
    const flipConfig = { duration: FLIP_MS, easing: Easing.bezier(...motion.curve) };

    if (phase === 'unlocking') {
      tap();
      const opened = (finished?: boolean) => {
        'worklet';
        if (finished) scheduleOnRN(dispatch, 'opened');
      };
      unlock.value = withTiming(1, reduced ? fade : claspConfig);
      flip.value = reduced ? withTiming(1, fade, opened) : withDelay(FLIP_DELAY_MS, withTiming(1, flipConfig, opened));
    }

    if (phase === 'closing') {
      const closed = (finished?: boolean) => {
        'worklet';
        if (!finished) return;
        scheduleOnRN(tap);
        scheduleOnRN(dispatch, 'closed');
      };
      flip.value = withTiming(0, reduced ? fade : flipConfig);
      unlock.value = reduced ? withTiming(0, fade, closed) : withDelay(FLIP_MS, withTiming(0, claspConfig, closed));
    }

    if (phase === 'choices') setShakes(0);
  }, [phase, reduced, flip, unlock]);

  function fail(message: string) {
    setShakes((count) => count + 1);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    AccessibilityInfo.announceForAccessibility(message);
  }

  if (!loaded) return null;

  const bookTop = (stage.height - height) / 2;
  const from = { x: (screen.width - width) / 2, y: stage.y + bookTop, width, height };
  const tagWidth = width * 0.73;

  return (
    <SafeAreaProvider>
      <View style={styles.root} onLayout={(event) => setScreen(event.nativeEvent.layout)}>
        <SafeAreaView style={styles.desk}>
          <StatusBar style="dark" />
          <View style={styles.stage} onLayout={(event) => setStage(event.nativeEvent.layout)} {...tilt.touch}>
            <Animated.View style={bookStyle}>
              <Book width={width} height={height} open={signedIn} flip={flip} unlock={unlock} tiltX={tilt.x} tiltY={tilt.y} />
            </Animated.View>
            <Animated.View pointerEvents="none" style={[styles.veil, { top: -stage.y }, veilStyle]} />
            {phase === 'choices' && stage.height > 0 ? (
              <Animated.View
                entering={FadeIn.duration(220)}
                exiting={FadeOut.duration(120)}
                style={[styles.tag, { width: tagWidth, bottom: bookTop + 30, left: (window.width - tagWidth) / 2 + 10 }]}
              >
                {notice ? (
                  <Text accessibilityLiveRegion="polite" style={styles.notice}>
                    {notice}
                  </Text>
                ) : null}
                <CoverTag onChoose={dispatch} />
              </Animated.View>
            ) : null}
            <KeyboardAvoidingView behavior="padding" pointerEvents="box-none" style={styles.overlay}>
              {expanded ? (
                <Sheet shakes={shakes}>
                  <View key={phase} style={styles.content}>
                    {phase === 'login' && (
                      <LoginForm onSignedIn={admit} onError={fail} onSwitch={() => dispatch('register')} onClose={dismiss} />
                    )}
                    {phase === 'register' && (
                      <RegisterForm onSent={() => dispatch('sent')} onError={fail} onSwitch={() => dispatch('login')} onClose={dismiss} />
                    )}
                    {phase === 'checkEmail' && <CheckEmailSlip onLogin={() => dispatch('login')} onClose={dismiss} />}
                  </View>
                </Sheet>
              ) : null}
            </KeyboardAvoidingView>
          </View>
        </SafeAreaView>
        {signedIn && user && screen.height > 0 ? (
          <HomeScreen user={user} flip={flip} from={from} screen={screen} shown={phase === 'open'} />
        ) : null}
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  desk: {
    flex: 1,
    backgroundColor: colors.desk,
    experimental_backgroundImage: `radial-gradient(circle at 50% 40%, ${colors.desk} 45%, ${colors.deskEdge})`,
  },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  root: { flex: 1, backgroundColor: colors.desk },
  veil: { ...StyleSheet.absoluteFill, backgroundColor: colors.desk },
  tag: { position: 'absolute', gap: 8 },
  notice: {
    padding: 10,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: colors.paper,
    fontFamily: fonts.medium,
    fontSize: 16,
    color: colors.error,
    textAlign: 'center',
  },
  overlay: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end' },
  content: { flexShrink: 1 },
});
