import type { ComponentProps, ReactNode } from 'react';
import { ScrollView, type StyleProp, Text, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import { radius, space, text } from '../theme';
import { themed, useColors } from '../themed';
import { Icon } from './Icon';

const RINGS = [70, 125, 180, 235];

export function Rings() {
  const colors = useColors();
  const styles = useStyles();
  return (
    <Svg viewBox="0 0 240 240" style={styles.rings}>
      {RINGS.map((r) => (
        <Circle key={r} cx={240} cy={0} r={r} fill="none" stroke={colors.teal} strokeWidth={1} strokeOpacity={0.3} />
      ))}
    </Svg>
  );
}

type ScreenProps = {
  title: string;
  caption?: string;
  top?: ReactNode;
  action?: ReactNode;
  footer?: ReactNode;
  scroll?: ComponentProps<typeof ScrollView>;
  children: ReactNode;
};

export function Screen({ title, caption, top, action, footer, scroll, children }: ScreenProps) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.page, { paddingTop: insets.top }]}>
      <ScrollView {...scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingBottom: space.xxl + (footer ? 0 : insets.bottom) }]}>
        {top}
        <View style={styles.heading}>
          <View style={styles.headingText}>
            {caption ? (
              <Text accessibilityLiveRegion="polite" style={styles.caption}>
                {caption}
              </Text>
            ) : null}
            <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.title}>
              {title}
            </Text>
          </View>
          {action}
        </View>
        {children}
      </ScrollView>
      {footer}
    </View>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>
        {title}
      </Text>
      {children}
    </View>
  );
}

export function Card({ dark, style, children }: { dark?: boolean; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={[styles.card, dark && styles.dark, style]}>
      {dark ? <Rings /> : null}
      {children}
    </View>
  );
}

export function CornerArrow() {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={styles.notch}>
      <View style={styles.arrow}>
        <Icon name="open" color={colors.ink} size={22} />
      </View>
    </View>
  );
}

const useStyles = themed((colors) => ({
  rings: { position: 'absolute', top: 0, right: 0, width: '100%', maxWidth: 360, aspectRatio: 1 },
  page: { flex: 1, backgroundColor: colors.page },
  content: { gap: space.md, paddingHorizontal: space.edge, paddingTop: space.lg },
  heading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.md, marginBottom: space.sm },
  headingText: { flexGrow: 1, flexShrink: 1 },
  caption: { ...text.caption, color: colors.muted },
  title: { ...text.title, color: colors.ink },
  section: { gap: space.md, marginTop: space.edge },
  sectionTitle: { ...text.heading, color: colors.ink },
  card: { gap: space.md, padding: space.lg, borderRadius: radius.card, backgroundColor: colors.card },
  dark: { overflow: 'hidden', padding: space.edge, borderRadius: radius.hero, backgroundColor: colors.deep },
  notch: { position: 'absolute', top: -10, right: -10, padding: 10, borderRadius: 38, backgroundColor: colors.page },
  arrow: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
}));
