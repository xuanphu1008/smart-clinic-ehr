import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { AccessibilityInfo, AppState, Linking } from 'react-native';

import { SecondaryButton } from '../ui/buttons';
import { Notice } from '../ui/Notice';
import { useLock } from './LockProvider';
import { allowExactTimes, allowReminders, exactTimesAllowed, remindersAllowed } from './notifications';

const BLOCKED = 'Máy đang chặn thông báo của ứng dụng.';

export function useReminderPermission() {
  const { hold } = useLock();
  const [allowed, setAllowed] = useState(true);
  const [refused, setRefused] = useState(false);
  const [exact, setExact] = useState(true);

  useFocusEffect(
    useCallback(() => {
      async function check() {
        const granted = await remindersAllowed();
        setAllowed(granted);
        if (granted) setRefused(false);
        setExact(await exactTimesAllowed());
      }
      void check();
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') void check();
      });
      return () => subscription.remove();
    }, []),
  );

  const forget = useCallback(() => setRefused(false), []);

  async function ask() {
    setRefused(false);
    const granted = await hold(allowReminders);
    if (granted) setAllowed(true);
    else {
      setRefused(true);
      AccessibilityInfo.announceForAccessibility(BLOCKED);
    }
    return granted;
  }

  const askExact = async () => setExact(await hold(allowExactTimes));

  return { allowed, refused, exact, ask, askExact, forget };
}

export function BlockedNotice() {
  return (
    <>
      <Notice danger text={BLOCKED} />
      <SecondaryButton label="Mở cài đặt của máy" onPress={() => Linking.openSettings()} />
    </>
  );
}
