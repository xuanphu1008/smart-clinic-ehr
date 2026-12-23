import type { CurrentUser } from '@smart-clinic/shared';
import { useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';

import { login } from '../auth/actions';
import { webUrl } from '../lib/supabase';
import { colors, fonts } from '../theme';
import { Field } from '../ui/Field';
import { InkStamp } from '../ui/InkStamp';
import { TagButton } from '../ui/TagButton';
import { formStyles } from './formStyles';

type LoginFormProps = {
  onSignedIn: (user: CurrentUser) => void;
  onError: (message: string) => void;
  onSwitch: () => void;
  onClose: () => void;
};

export function LoginForm({ onSignedIn, onError, onSwitch, onClose }: LoginFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'confirmed'>('idle');

  async function submit() {
    if (state !== 'idle') return;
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
    <>
      <Text accessibilityRole="header" style={formStyles.title}>
        Đăng nhập
      </Text>
      <ScrollView style={formStyles.scroll} contentContainerStyle={formStyles.fields} keyboardShouldPersistTaps="handled">
        <Field
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
        />
        <Field
          label="Mật khẩu"
          value={password}
          onChangeText={setPassword}
          autoCapitalize="none"
          autoComplete="current-password"
          secureTextEntry
          onSubmitEditing={submit}
        />
        <Text accessibilityRole="link" onPress={() => Linking.openURL(`${webUrl}/forgot-password`)} style={styles.link}>
          Quên mật khẩu?
        </Text>
      </ScrollView>
      {message ? (
        <Text accessibilityLiveRegion="assertive" style={formStyles.message}>
          {message}
        </Text>
      ) : null}
      {state === 'confirmed' ? (
        <InkStamp text="Đã xác nhận" />
      ) : (
        <>
          <TagButton label={state === 'sending' ? 'Đang mở…' : 'Mở sổ'} onPress={submit} disabled={state === 'sending'} />
          <View style={formStyles.footer}>
            <TagButton label="Đăng ký" quiet onPress={onSwitch} disabled={state === 'sending'} />
            <TagButton label="Đóng" quiet onPress={onClose} disabled={state === 'sending'} />
          </View>
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  link: {
    minHeight: 44,
    paddingVertical: 10,
    fontFamily: fonts.medium,
    fontSize: 16,
    color: colors.onCognac,
    textDecorationLine: 'underline',
  },
});
