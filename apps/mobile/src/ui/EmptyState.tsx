import type { ReactNode } from 'react';
import { StyleSheet, Text } from 'react-native';

import { colors, fonts } from '../theme';
import { SecondaryButton } from './buttons';
import { Card } from './Card';

export function EmptyState({ title, detail, children }: { title: string; detail?: string; children?: ReactNode }) {
  return (
    <Card>
      <Text style={styles.title}>{title}</Text>
      {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      {children}
    </Card>
  );
}

export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Card style={styles.error}>
      <Text accessibilityLiveRegion="polite" style={styles.errorText}>
        {message}
      </Text>
      <SecondaryButton label="Thử lại" onPress={onRetry} />
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 26, color: colors.ink },
  detail: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.muted },
  error: { backgroundColor: colors.dangerSoft },
  errorText: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 24, color: colors.danger },
});
