import { type ReactNode, useState } from 'react';
import { Text, TextInput, type TextInputProps, View } from 'react-native';

import { fonts, radius, space, text } from '../theme';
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
  field: { gap: space.sm },
  label: { ...text.body, fontFamily: fonts.medium, color: colors.ink },
  box: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    borderRadius: radius.field,
    borderWidth: 1,
    borderColor: colors.muted,
    backgroundColor: colors.card,
  },
  focused: { borderWidth: 2, borderColor: colors.primary, paddingHorizontal: space.lg - 1 },
  invalid: { borderColor: colors.danger },
  input: { ...text.body, flex: 1, minHeight: 52, padding: 0, color: colors.ink },
  tall: { minHeight: 128, alignItems: 'flex-start', paddingTop: space.lg, paddingBottom: space.md },
  tallInput: { minHeight: 96, textAlignVertical: 'top' },
  eye: { width: 48, height: 48, marginRight: -space.md, alignItems: 'center', justifyContent: 'center' },
  error: { ...text.body, fontFamily: fonts.medium, color: colors.danger },
}));
