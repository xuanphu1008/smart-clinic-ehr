import { useNavigation } from '@react-navigation/native';
import { Linking, Text, View } from 'react-native';

import { webUrl } from '../lib/supabase';
import { fonts, radius } from '../theme';
import { themed, useColors } from '../themed';
import { Icon, type IconName } from './Icon';
import { PressScale } from './PressScale';

type ButtonProps = { label: string; onPress: () => void; disabled?: boolean };

export function PrimaryButton({ label, icon, onPress, disabled }: ButtonProps & { icon?: IconName }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <PressScale accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={[styles.button, styles.primary, disabled && styles.disabled]}>
      {icon ? <Icon name={icon} color={colors.onMint} /> : null}
      <Text style={[styles.label, styles.onMint]}>{label}</Text>
    </PressScale>
  );
}

export function SecondaryButton({ label, onPress, disabled }: ButtonProps) {
  const styles = useStyles();
  return (
    <PressScale accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={[styles.button, styles.secondary, disabled && styles.disabled]}>
      <Text style={styles.label}>{label}</Text>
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

export function RoundButton({ label, icon, primary, onPress, disabled }: ButtonProps & { icon: IconName; primary?: boolean }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <PressScale
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.round, primary ? styles.primary : styles.secondary, disabled && styles.disabled]}
    >
      <Icon name={icon} color={primary ? colors.onMint : colors.ink} size={24} />
    </PressScale>
  );
}

export function BackButton({ disabled }: { disabled?: boolean }) {
  const styles = useStyles();
  const { goBack } = useNavigation();
  return (
    <View style={styles.back}>
      <RoundButton icon="back" label="Quay lại" onPress={goBack} disabled={disabled} />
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
  button: { minHeight: 60, flexDirection: 'row', gap: 10, paddingHorizontal: 24, paddingVertical: 12, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill },
  back: { alignSelf: 'flex-start' },
  round: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  primary: { backgroundColor: colors.mint },
  secondary: { backgroundColor: colors.card },
  danger: { backgroundColor: colors.danger },
  onMint: { color: colors.onMint },
  onDanger: { color: colors.onDanger },
  disabled: { opacity: 0.7 },
  label: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 16, color: colors.ink, textAlign: 'center' },
  link: { minHeight: 48, justifyContent: 'center' },
  linkText: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink, textDecorationLine: 'underline' },
  web: { minHeight: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 32, borderWidth: 1, borderColor: colors.muted },
  webText: { flex: 1, fontFamily: fonts.medium, fontSize: 16, lineHeight: 24, color: colors.ink },
  line: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  question: { fontFamily: fonts.body, fontSize: 16, color: colors.muted, textAlign: 'center' },
}));
