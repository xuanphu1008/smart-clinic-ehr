import { type ReactNode, useState } from 'react';
import { StyleSheet, Text, TextInput, type TextInputProps, View } from 'react-native';

import { colors, fonts } from '../theme';
import { Icon, type IconName } from './Icon';
import { PressScale } from './PressScale';

type FieldProps = TextInputProps & { label: string; icon: IconName; error?: string; secret?: boolean };

export function Field({ label, icon, error, secret, ...input }: FieldProps) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);

  return (
    <Labelled label={label} error={error}>
      <View style={[fieldStyles.box, focused && fieldStyles.focused, !!error && fieldStyles.invalid]}>
        <Icon name={icon} color={focused ? colors.cover : colors.muted} />
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={error}
          placeholderTextColor={colors.muted}
          secureTextEntry={secret && hidden}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={fieldStyles.input}
          {...input}
        />
        {secret ? (
          <PressScale accessibilityLabel={hidden ? 'Hiện mật khẩu' : 'Ẩn mật khẩu'} onPress={() => setHidden(!hidden)} style={fieldStyles.eye}>
            <Icon name={hidden ? 'eye' : 'eyeOff'} color={colors.muted} />
          </PressScale>
        ) : null}
      </View>
    </Labelled>
  );
}

export function Labelled({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <View style={fieldStyles.field}>
      <Text style={fieldStyles.label}>{label}</Text>
      {children}
      {error ? <Text style={fieldStyles.error}>{error}</Text> : null}
    </View>
  );
}

export const fieldStyles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontFamily: fonts.medium, fontSize: 16, color: colors.ink },
  box: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  focused: { borderColor: colors.cover, boxShadow: '0px 0px 0px 3px rgba(63,94,78,0.16)' },
  invalid: { borderColor: colors.error },
  input: { flex: 1, height: 50, padding: 0, fontFamily: fonts.body, fontSize: 16, color: colors.ink },
  eye: { width: 44, height: 44, marginRight: -12, alignItems: 'center', justifyContent: 'center' },
  error: { fontFamily: fonts.medium, fontSize: 16, color: colors.error },
});
