import { useNavigation } from '@react-navigation/native';
import { Linking, Text, View } from 'react-native';

import { webUrl } from '../lib/supabase';
import { fonts, radius, space, text } from '../theme';
import { themed, useColors } from '../themed';
import { Icon, type IconName } from './Icon';
import { PressScale } from './PressScale';

type ButtonProps = { label: string; onPress: () => void; disabled?: boolean };

export function PrimaryButton({ label, icon, onDark, onPress, disabled }: ButtonProps & { icon?: IconName; onDark?: boolean }) {
  const colors = useColors();
  const styles = useStyles();
  const color = onDark ? colors.onMint : colors.onPrimary;
  return (
    <PressScale
      accessibilityState={{ disabled }}
      disabled={disabled}
      layer={color}
      onPress={onPress}
      style={[styles.button, onDark ? styles.mint : styles.primary, disabled && styles.disabled]}
    >
      {icon ? <Icon name={icon} color={color} /> : null}
      <Text style={[styles.label, { color }]}>{label}</Text>
    </PressScale>
  );
}

export function SecondaryButton({ label, icon, compact, accessibilityLabel, onPress, disabled }: ButtonProps & { icon?: IconName; compact?: boolean; accessibilityLabel?: string }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <PressScale
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, styles.secondary, compact && styles.compact, disabled && styles.disabled]}
    >
      {icon ? <Icon name={icon} color={colors.onSoft} /> : null}
      <Text style={[styles.label, styles.onSoft]}>{label}</Text>
    </PressScale>
  );
}

export function DangerButton({ label, onPress, disabled }: ButtonProps) {
  const styles = useStyles();
  return (
    <PressScale accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={[styles.button, styles.danger, disabled && styles.disabled]}>
      <Text style={[styles.label, styles.onDanger]}>{label}</Text>
    </PressScale>
  );
}

export function RoundButton({ label, icon, onPress, disabled }: ButtonProps & { icon: IconName }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <PressScale accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={[styles.round, disabled && styles.disabled]}>
      <Icon name={icon} color={colors.ink} size={24} />
    </PressScale>
  );
}

export function TextButton({ label, icon, accessibilityLabel, onPress, disabled }: ButtonProps & { icon?: IconName; accessibilityLabel?: string }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <PressScale
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.textButton, disabled && styles.disabled]}
    >
      {icon ? <Icon name={icon} color={colors.onSoft} /> : null}
      <Text style={[styles.label, styles.onSoft]}>{label}</Text>
    </PressScale>
  );
}

export function BackButton({ label, disabled }: { label?: string; disabled?: boolean }) {
  const styles = useStyles();
  const { goBack } = useNavigation();
  return (
    <View style={styles.back}>
      <RoundButton icon="back" label="Quay lại" onPress={goBack} disabled={disabled} />
      {label ? <Text style={styles.backLabel}>{label}</Text> : null}
    </View>
  );
}

export function TextLink({ label, onPress, disabled }: ButtonProps) {
  const styles = useStyles();
  return (
    <PressScale accessibilityRole="link" disabled={disabled} onPress={onPress} style={styles.link}>
      <Text style={styles.linkText}>{label}</Text>
    </PressScale>
  );
}

export function WebLink({ label, path }: { label: string; path: string }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <PressScale accessibilityRole="link" onPress={() => Linking.openURL(`${webUrl}${path}`)} style={styles.web}>
      <Text style={styles.webText}>{label}</Text>
      <Icon name="open" color={colors.ink} />
    </PressScale>
  );
}

export function SwitchLine({ question, action, onPress, disabled }: { question: string; action: string; onPress: () => void; disabled?: boolean }) {
  const styles = useStyles();
  return (
    <PressScale accessibilityRole="link" disabled={disabled} onPress={onPress} style={styles.line}>
      <Text style={styles.question}>
        {question} <Text style={styles.linkText}>{action}</Text>
      </Text>
    </PressScale>
  );
}

const useStyles = themed((colors) => ({
  button: { minHeight: 52, flexDirection: 'row', gap: space.sm, paddingHorizontal: space.xl, paddingVertical: space.md, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill },
  compact: { minHeight: 48, alignSelf: 'flex-start', paddingLeft: space.lg, paddingRight: space.edge, paddingVertical: space.sm },
  back: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  backLabel: { ...text.body, flexShrink: 1, fontFamily: fonts.bold, color: colors.ink },
  textButton: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, paddingHorizontal: space.sm, borderRadius: radius.field },
  round: { width: 48, height: 48, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  primary: { backgroundColor: colors.primary },
  mint: { backgroundColor: colors.mint },
  secondary: { backgroundColor: colors.soft },
  danger: { backgroundColor: colors.danger },
  onSoft: { color: colors.onSoft },
  onDanger: { color: colors.onDanger },
  disabled: { opacity: 0.7 },
  label: { ...text.body, flexShrink: 1, fontFamily: fonts.bold, textAlign: 'center' },
  link: { minHeight: 48, justifyContent: 'center', borderRadius: radius.field },
  linkText: { ...text.body, fontFamily: fonts.bold, color: colors.ink, textDecorationLine: 'underline' },
  web: { minHeight: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md, paddingHorizontal: space.xl, paddingVertical: space.md, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.muted },
  webText: { ...text.body, flex: 1, fontFamily: fonts.medium, color: colors.ink },
  line: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: radius.field },
  question: { ...text.body, color: colors.muted, textAlign: 'center' },
}));
