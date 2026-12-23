import { StyleSheet, Text, TextInput, type TextInputProps, View } from 'react-native';

import { colors, fonts } from '../theme';

export function Field({ label, error, style, ...input }: TextInputProps & { label: string; error?: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={error}
        placeholderTextColor={colors.muted}
        style={[styles.input, error && styles.invalid, style]}
        {...input}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

export const fieldStyles = StyleSheet.create({
  field: { gap: 4 },
  label: { fontFamily: fonts.medium, fontSize: 16, color: colors.onCognac },
  input: {
    minHeight: 48,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: 'transparent',
    paddingHorizontal: 12,
    backgroundColor: colors.paper,
    fontFamily: fonts.body,
    fontSize: 16,
    color: colors.ink,
  },
  invalid: { borderColor: colors.onCognacError },
  error: { fontFamily: fonts.medium, fontSize: 16, color: colors.onCognacError },
});

const styles = fieldStyles;
