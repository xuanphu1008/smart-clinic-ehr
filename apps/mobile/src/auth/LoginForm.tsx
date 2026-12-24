import type { CurrentUser } from '@smart-clinic/shared';
import { useState } from 'react';
import { Linking, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { login } from './actions';
import { webUrl } from '../lib/supabase';
import { themed, useColors } from '../themed';
import { PrimaryButton, SwitchLine, TextLink } from '../ui/buttons';
import { Field } from '../ui/Field';
import { Icon } from '../ui/Icon';
import { SheetLayout } from './SheetLayout';

type LoginFormProps = {
  onSignedIn: (user: CurrentUser) => void;
  onError: (message: string) => void;
  onSwitch: () => void;
  onClose: () => void;
};

export function LoginForm({ onSignedIn, onError, onSwitch, onClose }: LoginFormProps) {
  const colors = useColors();
  const styles = useStyles();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'confirmed'>('idle');
  const busy = state !== 'idle';

  async function submit() {
    if (busy) return;
    setState('sending');
    setMessage('');
    const result = await login(email, password);
    if ('message' in result) {
      setState('idle');
      setMessage(result.message);
      onError(result.message);
      return;
    }
    setState('confirmed');
    onSignedIn(result.user);
  }

  return (
    <SheetLayout
      title="Đăng nhập"
      subtitle="Xem lịch khám và hồ sơ sức khỏe của gia đình bạn."
      message={message}
      onClose={onClose}
      footer={
        state === 'confirmed' ? (
          <Animated.View entering={ZoomIn.duration(220)} accessibilityLabel="Đã xác nhận" style={styles.confirmed}>
            <View style={styles.tick}>
              <Icon name="check" color={colors.onPrimary} size={32} />
            </View>
          </Animated.View>
        ) : (
          <>
            <PrimaryButton label={state === 'sending' ? 'Đang đăng nhập…' : 'Đăng nhập'} onPress={submit} disabled={busy} />
            <SwitchLine question="Chưa có tài khoản?" action="Đăng ký" onPress={onSwitch} disabled={busy} />
          </>
        )
      }
    >
      <Field
        label="Email"
        icon="mail"
        placeholder="email@vidu.com"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
      />
      <View>
        <Field
          label="Mật khẩu"
          icon="lock"
          placeholder="Nhập mật khẩu"
          secret
          value={password}
          onChangeText={setPassword}
          autoCapitalize="none"
          autoComplete="current-password"
          onSubmitEditing={submit}
        />
        <View style={styles.forgot}>
          <TextLink label="Quên mật khẩu?" onPress={() => Linking.openURL(`${webUrl}/forgot-password`)} />
        </View>
      </View>
    </SheetLayout>
  );
}

const useStyles = themed((colors) => ({
  forgot: { alignItems: 'flex-end' },
  confirmed: { height: 112, alignItems: 'center', justifyContent: 'center' },
  tick: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
}));
