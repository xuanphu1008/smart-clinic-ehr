import { type ReactNode, useState } from 'react';
import { Text, TextInput, type TextInputProps, View } from 'react-native';

import { fonts, radius } from '../theme';
import { themed, useColors } from '../themed';
import { Icon, type IconName } from './Icon';
import { PressScale } from './PressScale';

type FieldProps = TextInputProps & { label: string; icon: IconName; error?: string; secret?: boolean };

export function Field({ label, icon, error, secret, ...input }: FieldProps) {
  const colors = useColors();
  const fieldStyles = useFieldStyles();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);

  return (
    <Labelled label={label} error={error}>
      <View style={[fieldStyles.box, focused && fieldStyles.focused, !!error && fieldStyles.invalid, input.multiline && fieldStyles.tall]}>
        <Icon name={icon} color={focused ? colors.ink : colors.muted} />
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={error}
          placeholderTextColor={colors.muted}
          secureTextEntry={secret && hidden}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[fieldStyles.input, input.multiline && fieldStyles.tallInput]}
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
  const fieldStyles = useFieldStyles();
  return (
    <View style={fieldStyles.field}>
      <Text style={fieldStyles.label}>{label}</Text>
      {children}
      {error ? <Text style={fieldStyles.error}>{error}</Text> : null}
    </View>
  );
}

export const useFieldStyles = themed((colors) => ({
  field: { gap: 6 },
  label: { fontFamily: fonts.medium, fontSize: 16, color: colors.ink },
  box: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    borderRadius: radius.field,
    borderWidth: 1,
    borderColor: colors.muted,
    backgroundColor: colors.card,
  },
  focused: { borderWidth: 2, borderColor: colors.ink, paddingHorizontal: 15 },
  invalid: { borderColor: colors.danger },
  input: { flex: 1, height: 52, padding: 0, fontFamily: fonts.body, fontSize: 16, color: colors.ink },
  tall: { height: undefined, minHeight: 128, alignItems: 'flex-start', paddingTop: 16, paddingBottom: 12 },
  tallInput: { height: undefined, minHeight: 96, lineHeight: 24, textAlignVertical: 'top' },
  eye: { width: 48, height: 48, marginRight: -12, alignItems: 'center', justifyContent: 'center' },
  error: { fontFamily: fonts.medium, fontSize: 16, color: colors.danger },
}));
