import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, fonts, shadows } from '../theme';

type TagButtonProps = {
  label: string;
  onPress: () => void;
  quiet?: boolean;
  disabled?: boolean;
};

export function TagButton({ label, onPress, quiet, disabled }: TagButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, quiet ? styles.quiet : styles.solid, pressed && styles.pressed, disabled && styles.disabled]}
    >
      <Text style={[styles.text, quiet && styles.quietText]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 48, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  solid: { backgroundColor: colors.paper, boxShadow: shadows.small },
  quiet: { borderWidth: 1, borderColor: 'rgba(250,247,242,0.55)' },
  pressed: { transform: [{ scale: 0.97 }] },
  disabled: { opacity: 0.7 },
  text: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  quietText: { color: colors.onCognac },
});
