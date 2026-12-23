import { StyleSheet, Text } from 'react-native';

import { colors, fonts } from '../theme';
import { PressScale } from './PressScale';

export function PrimaryButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <PressScale accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={[styles.primary, disabled && styles.disabled]}>
      <Text style={styles.primaryText}>{label}</Text>
    </PressScale>
  );
}

export function TextLink({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <PressScale accessibilityRole="link" disabled={disabled} onPress={onPress} style={styles.link}>
      <Text style={styles.linkText}>{label}</Text>
    </PressScale>
  );
}

export function SwitchLine({ question, action, onPress, disabled }: { question: string; action: string; onPress: () => void; disabled?: boolean }) {
  return (
    <PressScale accessibilityRole="link" disabled={disabled} onPress={onPress} style={styles.line}>
      <Text style={styles.question}>
        {question} <Text style={styles.linkText}>{action}</Text>
      </Text>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  primary: { height: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.cover },
  disabled: { opacity: 0.7 },
  primaryText: { fontFamily: fonts.bold, fontSize: 16, color: colors.paper },
  link: { minHeight: 44, justifyContent: 'center' },
  linkText: { fontFamily: fonts.bold, fontSize: 16, color: colors.cover },
  line: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  question: { fontFamily: fonts.body, fontSize: 16, color: colors.muted },
});
