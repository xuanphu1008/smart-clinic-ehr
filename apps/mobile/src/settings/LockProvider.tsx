import { authenticateAsync, getEnrolledLevelAsync, type LocalAuthenticationError, SecurityLevel } from 'expo-local-authentication';
import { allowScreenCaptureAsync, disableAppSwitcherProtectionAsync, enableAppSwitcherProtectionAsync, preventScreenCaptureAsync } from 'expo-screen-capture';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Keyboard, Platform, StyleSheet, View } from 'react-native';

import { LockScreen } from './LockScreen';
import { shouldLock } from './preferences';
import { usePreferences } from './PreferencesProvider';

export type Authenticate = (promptMessage: string) => Promise<boolean | 'unavailable'>;

const NO_SCREEN_LOCK: LocalAuthenticationError[] = ['not_enrolled', 'passcode_not_set', 'not_available'];

type Hold = <T>(run: () => Promise<T>) => Promise<T>;

const HELD_MS = 60_000;

const LockContext = createContext<{ locked: boolean; authenticate: Authenticate; hold: Hold } | null>(null);

export function useLock() {
  const value = useContext(LockContext);
  if (!value) throw new Error('useLock cần nằm trong LockProvider');
  return value;
}

export function LockProvider({ restored, children }: { restored: boolean; children: ReactNode }) {
  const { preferences } = usePreferences();
  const [locked, setLocked] = useState(() => restored && preferences.lock);
  const [opened, setOpened] = useState(!locked);
  const latest = useRef(preferences);
  const asking = useRef(false);
  const leftAt = useRef<number | null>(null);

  useEffect(() => {
    latest.current = preferences;
  });

  const lock = useCallback(() => {
    Keyboard.dismiss();
    setLocked(true);
  }, []);

  const settle = useCallback(() => {
    if (asking.current || leftAt.current === null) return;
    const { lock: enabled, lockAfter } = latest.current;
    if (enabled && shouldLock({ leftAt: leftAt.current, now: Date.now(), after: lockAfter })) lock();
    leftAt.current = null;
  }, [lock]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') return settle();
      if (state !== 'background') return;
      leftAt.current ??= Date.now();
      if (latest.current.lock && latest.current.lockAfter === 0 && !asking.current) lock();
    });
    return () => subscription.remove();
  }, [lock, settle]);

  const authenticate = useCallback<Authenticate>(
    async (promptMessage) => {
      if (asking.current) return false;
      asking.current = true;
      try {
        if ((await getEnrolledLevelAsync()) === SecurityLevel.NONE) return 'unavailable';
        const result = await authenticateAsync({ promptMessage, cancelLabel: 'Hủy' });
        if (!result.success) return NO_SCREEN_LOCK.includes(result.error) ? 'unavailable' : false;
        leftAt.current = null;
        setLocked(false);
        setOpened(true);
        return true;
      } catch (error) {
        console.warn(error);
        return false;
      } finally {
        asking.current = false;
        if (AppState.currentState === 'active') settle();
      }
    },
    [settle],
  );

  const hold = useCallback(
    async <T,>(run: () => Promise<T>) => {
      if (asking.current) return run();
      asking.current = true;
      try {
        return await run();
      } finally {
        if (leftAt.current !== null && Date.now() - leftAt.current < HELD_MS) leftAt.current = null;
        asking.current = false;
        if (AppState.currentState === 'active') settle();
      }
    },
    [settle],
  );

  useEffect(() => {
    if (!preferences.hide) return;
    const ios = Platform.OS === 'ios';
    (ios ? enableAppSwitcherProtectionAsync(1) : preventScreenCaptureAsync()).catch(console.warn);
    return () => {
      (ios ? disableAppSwitcherProtectionAsync() : allowScreenCaptureAsync()).catch(console.warn);
    };
  }, [preferences.hide]);

  const value = useMemo(() => ({ locked, authenticate, hold }), [locked, authenticate, hold]);

  return (
    <LockContext.Provider value={value}>
      <View style={styles.fill}>
        <View accessibilityElementsHidden={locked} importantForAccessibility={locked ? 'no-hide-descendants' : 'auto'} style={styles.fill}>
          {opened ? children : null}
        </View>
        {locked ? <LockScreen authenticate={authenticate} /> : null}
      </View>
    </LockContext.Provider>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
