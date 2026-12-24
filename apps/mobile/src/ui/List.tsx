import { Children, Fragment, isValidElement, type ReactNode } from 'react';
import { Text, View } from 'react-native';

import { fonts, radius, space, text } from '../theme';
import { themed } from '../themed';
import { PressScale } from './PressScale';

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
  children?: ReactNode;
};

export function ListRow({ title, detail, leading, trailing, onPress, accessibilityLabel, accessibilityHint, children }: ListRowProps) {
  const styles = useStyles();
  const content = (
    <>
      {leading}
      <View style={styles.text}>
        <Text style={styles.title}>{title}</Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
        {children}
      </View>
      {trailing}
    </>
  );

  return onPress ? (
    <PressScale accessibilityLabel={accessibilityLabel} accessibilityHint={accessibilityHint} onPress={onPress} style={styles.row}>
      {content}
    </PressScale>
  ) : (
    <View accessible accessibilityLabel={accessibilityLabel} style={styles.row}>
      {content}
    </View>
  );
}

const useStyles = themed((colors) => ({
  list: { overflow: 'hidden', borderRadius: radius.card, backgroundColor: colors.card },
  divider: { height: 1, backgroundColor: colors.line },
  row: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md },
  text: { flex: 1, gap: 2 },
  title: { ...text.body, fontFamily: fonts.medium, color: colors.ink },
  detail: { ...text.caption, color: colors.muted },
}));
