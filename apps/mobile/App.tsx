import { BeVietnamPro_400Regular, BeVietnamPro_500Medium, BeVietnamPro_600SemiBold } from '@expo-google-fonts/be-vietnam-pro';
import { Lora_600SemiBold } from '@expo-google-fonts/lora';
import type { CurrentUser } from '@smart-clinic/shared';
import { useFonts } from 'expo-font';
import * as Haptics from 'expo-haptics';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useReducer, useRef, useState } from 'react';
import { AccessibilityInfo, BackHandler, KeyboardAvoidingView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { restore } from './src/auth/actions';
import { Book } from './src/book/Book';
import { nextPhase, type Phase } from './src/book/phase';
import { useTilt } from './src/book/useTilt';
import { HomePage } from './src/home/HomePage';
import { supabase } from './src/lib/supabase';
import { colors } from './src/theme';
import { CheckEmailSlip } from './src/tag/CheckEmailSlip';
import { LoginForm } from './src/tag/LoginForm';
import { NameTag } from './src/tag/NameTag';
import { RegisterForm } from './src/tag/RegisterForm';
import { TagChoices } from './src/tag/TagChoices';

const WIDTH_SHARE = 0.79;
const ASPECT = 0.72;
const RESERVED_HEIGHT = 240;
const CLASP_MS = 200;
const FLIP_MS = 750;
const FADE_MS = 200;
const STAMP_MS = 500;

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
  const [stage, setStage] = useState(0);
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

  const bookStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 - recede.value * 0.03 }] }));
  const dimStyle = useAnimatedStyle(() => ({ opacity: recede.value * 0.22 }));

  useEffect(() => {
    recede.value = reduced ? 0 : withSpring(expanded ? 1 : 0, { duration: 420, dampingRatio: 1 });
  }, [expanded, reduced, recede]);

  function admit(next: CurrentUser) {
    setNotice('');
    setUser(next);
    stamp.current = setTimeout(() => dispatch('signedIn'), STAMP_MS);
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

  useEffect(() => {
    if (!expanded) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      dispatch('dismiss');
      return true;
    });
    return () => subscription.remove();
  }, [expanded]);

  useEffect(() => {
    const fade = { duration: FADE_MS, reduceMotion: ReduceMotion.Never };
    const claspConfig = { duration: CLASP_MS, easing: Easing.out(Easing.cubic) };
    const flipConfig = { duration: FLIP_MS, easing: Easing.inOut(Easing.cubic) };

    if (phase === 'unlocking') {
      tap();
      const opened = (finished?: boolean) => {
        'worklet';
        if (finished) scheduleOnRN(dispatch, 'opened');
      };
      unlock.value = withTiming(1, reduced ? fade : claspConfig);
      flip.value = reduced ? withTiming(1, fade, opened) : withDelay(CLASP_MS, withTiming(1, flipConfig, opened));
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

  const bookTop = (stage - height) / 2;
  const tagPlace =
    phase === 'register'
      ? { flex: 1, width, marginVertical: 8 }
      : phase === 'login' || phase === 'checkEmail'
        ? { flexShrink: 1, width, marginBottom: Math.max(8, bookTop + 8) }
        : { flexShrink: 1, width: width * 0.86, marginLeft: 20, marginBottom: Math.max(8, bookTop + height * 0.06) };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.desk}>
        <StatusBar style="dark" />
        <View style={styles.stage} onLayout={(event) => setStage(event.nativeEvent.layout.height)} {...tilt.touch}>
          <Animated.View style={bookStyle}>
            <Book
              width={width}
              height={height}
              open={signedIn}
              flip={flip}
              unlock={unlock}
              tiltX={tilt.x}
              tiltY={tilt.y}
              pages={signedIn && user ? <HomePage user={user} /> : null}
            />
            <Animated.View pointerEvents="none" style={[styles.dim, dimStyle]} />
          </Animated.View>
          {tagged && stage > 0 ? (
            <KeyboardAvoidingView behavior="padding" pointerEvents="box-none" style={styles.overlay}>
              <NameTag shakes={shakes} style={tagPlace}>
                <Animated.View key={phase} entering={FadeIn.duration(220)} style={styles.content}>
                  {phase === 'choices' && <TagChoices notice={notice} onChoose={dispatch} />}
                  {phase === 'login' && (
                    <LoginForm
                      onSignedIn={admit}
                      onError={fail}
                      onSwitch={() => dispatch('register')}
                      onClose={() => dispatch('dismiss')}
                    />
                  )}
                  {phase === 'register' && (
                    <RegisterForm
                      onSent={() => dispatch('sent')}
                      onError={fail}
                      onSwitch={() => dispatch('login')}
                      onClose={() => dispatch('dismiss')}
                    />
                  )}
                  {phase === 'checkEmail' && (
                    <CheckEmailSlip onLogin={() => dispatch('login')} onClose={() => dispatch('dismiss')} />
                  )}
                </Animated.View>
              </NameTag>
            </KeyboardAvoidingView>
          ) : null}
        </View>
      </SafeAreaView>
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
  dim: {
    ...StyleSheet.absoluteFill,
    borderTopLeftRadius: 4,
    borderBottomLeftRadius: 4,
    borderTopRightRadius: 14,
    borderBottomRightRadius: 14,
    backgroundColor: colors.ink,
  },
  overlay: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'flex-end' },
  content: { flexGrow: 1, flexShrink: 1, gap: 10 },
});
