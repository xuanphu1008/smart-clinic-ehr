import { Children, Fragment, isValidElement, type ReactNode } from 'react';
import { type AccessibilityRole, type AccessibilityState, Text, View } from 'react-native';

import { fonts, radius, space, text } from '../theme';
import { themed } from '../themed';
import { PressScale } from './PressScale';

export const insetAfter = (leading: number) => space.lg + leading + space.md;

export function List({ inset = space.lg, children }: { inset?: number; children: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.list}>
      {Children.toArray(children).map((child, index) => (
        <Fragment key={isValidElement(child) ? child.key : index}>
          {index ? <View style={[styles.divider, { marginLeft: inset }]} /> : null}
          {child}
        </Fragment>
      ))}
    </View>
  );
}

type ListRowProps = {
  title: string;
  detail?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  accessibilityRole?: AccessibilityRole;
  accessibilityState?: AccessibilityState;
  accent?: boolean;
  large?: boolean;
  children?: ReactNode;
};

export function ListRow({ title, detail, leading, trailing, onPress, accessibilityLabel, accessibilityHint, accessibilityRole = 'button', accessibilityState, accent, large, children }: ListRowProps) {
  const styles = useStyles();
  const content = (
    <>
      {leading}
      <View style={styles.text}>
        <Text maxFontSizeMultiplier={large ? 1.4 : undefined} style={[styles.title, large && styles.large, accent && styles.accent]}>{title}</Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
        {children}
      </View>
      {trailing}
    </>
  );

  return onPress ? (
    <PressScale still accessibilityRole={accessibilityRole} accessibilityLabel={accessibilityLabel} accessibilityHint={accessibilityHint} accessibilityState={accessibilityState} onPress={onPress} style={styles.row}>
      {content}
    </PressScale>
  ) : (
    <View accessible accessibilityLabel={accessibilityLabel} style={styles.row}>
      {content}
    </View>
  );
}

export function ValueRow({ label, value, quiet, accessibilityLabel }: { label: string; value: string; quiet?: boolean; accessibilityLabel?: string }) {
  const styles = useStyles();
  return (
    <View accessible accessibilityLabel={accessibilityLabel} style={styles.valueRow}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, quiet && styles.quiet]}>{value}</Text>
    </View>
  );
}

const useStyles = themed((colors) => ({
  list: { overflow: 'hidden', borderRadius: radius.card, backgroundColor: colors.card },
  divider: { height: 1, backgroundColor: colors.line },
  row: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md },
  text: { flex: 1, gap: space.xs },
  title: { ...text.body, fontFamily: fonts.medium, color: colors.ink },
  detail: { ...text.caption, color: colors.muted },
  large: { ...text.heading },
  accent: { color: colors.onSoft },
  valueRow: { minHeight: 56, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', alignContent: 'center', justifyContent: 'space-between', columnGap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md },
  label: { ...text.caption, color: colors.muted },
  value: { ...text.body, flexGrow: 1, maxWidth: '100%', fontFamily: fonts.medium, color: colors.ink, textAlign: 'right' },
  quiet: { fontFamily: fonts.body, color: colors.muted },
}));
