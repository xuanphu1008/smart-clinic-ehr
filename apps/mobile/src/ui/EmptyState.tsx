import type { ReactNode } from 'react';
import { Text } from 'react-native';

import { fonts } from '../theme';
import { themed } from '../themed';
import { SecondaryButton } from './buttons';
import { Card } from './Card';

export function EmptyState({ title, detail, children }: { title: string; detail?: string; children?: ReactNode }) {
  const styles = useStyles();
  return (
    <Card>
      <Text style={styles.title}>{title}</Text>
      {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      {children}
    </Card>
  );
}

export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  const styles = useStyles();
  return (
    <Card style={styles.error}>
      <Text accessibilityLiveRegion="polite" style={styles.errorText}>
        {message}
      </Text>
      <SecondaryButton label="Thử lại" onPress={onRetry} />
    </Card>
  );
}

const useStyles = themed((colors) => ({
  title: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 26, color: colors.ink },
  detail: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.muted },
  error: { backgroundColor: colors.dangerSoft },
  errorText: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 24, color: colors.danger },
}));
