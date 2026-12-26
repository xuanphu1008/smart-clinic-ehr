import {
  BeVietnamPro_400Regular,
  BeVietnamPro_500Medium,
  BeVietnamPro_600SemiBold,
} from '@expo-google-fonts/be-vietnam-pro';
import type { CurrentUser } from '@smart-clinic/shared';
import { useFonts } from 'expo-font';
import * as Haptics from 'expo-haptics';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Appearance, Keyboard, KeyboardAvoidingView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { LOCKED, LOGIN_UNAVAILABLE, restore, signOutLocal } from './src/auth/actions';
import { CheckEmailSlip } from './src/auth/CheckEmailSlip';
import { LoginForm } from './src/auth/LoginForm';
import { nextPhase } from './src/auth/phase';
import { RegisterForm } from './src/auth/RegisterForm';
import { Sheet } from './src/auth/Sheet';
import { useBack } from './src/auth/useBack';
import { Welcome } from './src/auth/Welcome';
import { DosesProvider } from './src/doses/DosesProvider';
import { keepOpenedAnswer, pendingAnswers } from './src/doses/pendingAnswers';
import { supabase } from './src/lib/supabase';
import { Tabs } from './src/nav/Tabs';
import { ProfilesProvider } from './src/profiles/ProfilesProvider';
import { savedAppearance } from './src/settings/appearance';
import { LockProvider } from './src/settings/LockProvider';
import { clearReminders } from './src/settings/notifications';
import { PreferencesProvider } from './src/settings/PreferencesProvider';
import { ReminderSync } from './src/settings/ReminderSync';
import { themed, useColors } from './src/themed';

const TICK_MS = 600;

Appearance.setColorScheme(savedAppearance());

export default function App() {
  const colors = useColors();
  const styles = useStyles();
  const [loaded] = useFonts({ BeVietnamPro_400Regular, BeVietnamPro_500Medium, BeVietnamPro_600SemiBold });
  const [phase, dispatch] = useReducer(nextPhase, 'booting');
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [restored, setRestored] = useState(false);
  const [notice, setNotice] = useState('');
  const [shakes, setShakes] = useState(0);
  const tick = useRef<ReturnType<typeof setTimeout>>(undefined);
  const expanded = phase === 'login' || phase === 'register' || phase === 'checkEmail';

  function admit(next: CurrentUser) {
    setNotice('');
    setRestored(false);
    setUser(next);
    Keyboard.dismiss();
    tick.current = setTimeout(() => dispatch('signedIn'), TICK_MS);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }

  const lock = useCallback(() => {
    setNotice(LOCKED);
    void signOutLocal();
  }, []);

  useEffect(() => {
    const kept = keepOpenedAnswer();
    restore().then(async (result) => {
      if (result && 'user' in result) {
        setRestored(true);
        setUser(result.user);
        dispatch('signedIn');
        return;
      }
      const message = result?.message ?? '';
      setNotice(message === LOGIN_UNAVAILABLE && (await kept) ? `${message} Câu trả lời về thuốc được giữ trên máy và gửi khi bạn vào lại.` : message);
      dispatch('noSession');
      if (!result) {
        supabase.auth.getSession().then(({ data, error }) => {
          if (!data.session && !error) void clearReminders();
        });
      }
    });
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event !== 'SIGNED_OUT') return;
      dispatch('logout');
      void clearReminders();
      void pendingAnswers.clear();
    });
    return () => {
      data.subscription.unsubscribe();
      clearTimeout(tick.current);
    };
  }, []);

  function dismiss() {
    Keyboard.dismiss();
    setShakes(0);
    dispatch('dismiss');
  }

  useBack(expanded, dismiss);

  function fail(message: string) {
    setShakes((count) => count + 1);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    AccessibilityInfo.announceForAccessibility(message);
  }

  if (!loaded) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      <View style={styles.root}>
        {phase === 'open' && user ? (
          <PreferencesProvider key={user.id} userId={user.id}>
            <LockProvider restored={restored}>
              <ProfilesProvider user={user} onLocked={lock}>
                <DosesProvider>
                  <ReminderSync />
                  <Tabs />
                </DosesProvider>
              </ProfilesProvider>
            </LockProvider>
          </PreferencesProvider>
        ) : phase === 'booting' ? (
          <ActivityIndicator accessibilityLabel="Đang mở ứng dụng" color={colors.ink} style={styles.fill} />
        ) : (
          <SafeAreaView style={styles.fill}>
            <View
              accessibilityElementsHidden={expanded}
              importantForAccessibility={expanded ? 'no-hide-descendants' : 'auto'}
              style={styles.fill}
            >
              <Welcome notice={notice} onChoose={dispatch} />
            </View>
          </SafeAreaView>
        )}
        {expanded ? (
          <>
            <Animated.View entering={FadeIn.duration(220)} exiting={FadeOut.duration(160)} style={styles.veil} />
            <SafeAreaView pointerEvents="box-none" style={StyleSheet.absoluteFill}>
              <KeyboardAvoidingView behavior="padding" pointerEvents="box-none" style={styles.overlay}>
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
              </KeyboardAvoidingView>
            </SafeAreaView>
          </>
        ) : null}
      </View>
    </SafeAreaProvider>
  );
}

const useStyles = themed((colors) => ({
  root: { flex: 1, backgroundColor: colors.page },
  fill: { flex: 1 },
  veil: { ...StyleSheet.absoluteFill, backgroundColor: colors.veil },
  overlay: { flex: 1, justifyContent: 'flex-end' },
  content: { flexShrink: 1 },
}));
