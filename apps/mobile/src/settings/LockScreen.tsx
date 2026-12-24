import { useCallback, useEffect, useState } from 'react';
import { AccessibilityInfo, AppState, BackHandler, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useBack } from '../auth/useBack';
import { radius, space, text } from '../theme';
import { themed, useColors } from '../themed';
import { PrimaryButton, SecondaryButton } from '../ui/buttons';
import { Icon } from '../ui/Icon';
import { signOutHere } from './account';
import type { Authenticate } from './LockProvider';

const UNAVAILABLE = 'Máy chưa đặt khóa màn hình nên không mở được bằng cách này. Vui lòng đăng xuất rồi đăng nhập lại bằng mật khẩu.';

export function LockScreen({ authenticate }: { authenticate: Authenticate }) {
  const colors = useColors();
  const styles = useStyles();
  const [message, setMessage] = useState('');
  const [leaving, setLeaving] = useState(false);

  const unlock = useCallback(async () => {
    setMessage('');
    if ((await authenticate('Mở khóa Smart Clinic')) !== 'unavailable') return;
    setMessage(UNAVAILABLE);
    AccessibilityInfo.announceForAccessibility(UNAVAILABLE);
  }, [authenticate]);

  useEffect(() => {
    if (AppState.currentState === 'active') {
      void unlock();
      return;
    }
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      subscription.remove();
      void unlock();
    });
    return () => subscription.remove();
  }, [unlock]);

  useBack(true, BackHandler.exitApp);

  async function signOut() {
    setLeaving(true);
    if (!(await signOutHere())) setLeaving(false);
  }

  return (
    <View style={styles.page}>
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.middle}>
            <View style={styles.mark}>
              <Icon name="lock" color={colors.onSoft} size={32} />
            </View>
            <Text accessibilityRole="header" style={styles.title}>
              Ứng dụng đang khóa
            </Text>
            <Text style={styles.body}>Mở bằng vân tay, khuôn mặt hoặc mã khóa màn hình của máy.</Text>
            {message ? <Text style={styles.message}>{message}</Text> : null}
          </View>
          <View style={styles.actions}>
            <PrimaryButton label="Mở khóa" onPress={unlock} />
            <SecondaryButton label={leaving ? 'Đang đăng xuất…' : 'Đăng xuất'} disabled={leaving} onPress={signOut} />
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const useStyles = themed((colors) => ({
  page: { ...StyleSheet.absoluteFill, backgroundColor: colors.page },
  fill: { flex: 1 },
  content: { flexGrow: 1, gap: space.xxl, padding: space.edge },
  middle: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: space.md },
  mark: { width: 80, height: 80, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill, backgroundColor: colors.soft },
  title: { ...text.title, color: colors.ink, textAlign: 'center' },
  body: { ...text.body, color: colors.muted, textAlign: 'center' },
  message: { ...text.body, color: colors.danger, textAlign: 'center' },
  actions: { gap: space.md },
}));
