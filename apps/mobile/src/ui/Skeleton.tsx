import { type ReactNode, useEffect } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { radius, space } from '../theme';
import { themed } from '../themed';

export function Skeleton({ label, height, count = 1 }: { label?: string; height: number; count?: number }) {
  const styles = useStyles();
  return (
    <Pulse label={label} style={styles.stack}>
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={[styles.block, { height }]} />
      ))}
    </Pulse>
  );
}

export function SkeletonList({ label, rows = 3, avatar }: { label?: string; rows?: number; avatar?: boolean }) {
  const styles = useStyles();
  return (
    <Pulse label={label} style={styles.list}>
      {Array.from({ length: rows }, (_, index) => (
        <View key={index}>
          {index ? <View style={styles.divider} /> : null}
          <View style={styles.row}>
            {avatar ? <View style={styles.circle} /> : null}
            <View style={styles.bars}>
              <View style={styles.title} />
              <View style={styles.detail} />
            </View>
          </View>
        </View>
      ))}
    </Pulse>
  );
}

function Pulse({ label, style, children }: { label?: string; style: StyleProp<ViewStyle>; children: ReactNode }) {
  const reduced = useReducedMotion();
  const opacity = useSharedValue(1);
  const pulse = useAnimatedStyle(() => ({ opacity: opacity.value }));

  useEffect(() => {
    if (!reduced) opacity.value = withRepeat(withTiming(0.45, { duration: 1100 }), -1, true);
    return () => cancelAnimation(opacity);
  }, [reduced, opacity]);

  return (
    <View
      accessible={!!label}
      accessibilityRole={label ? 'progressbar' : undefined}
      accessibilityLabel={label}
      accessibilityElementsHidden={!label}
      importantForAccessibility={label ? 'auto' : 'no-hide-descendants'}
    >
      <Animated.View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[style, pulse]}>
        {children}
      </Animated.View>
    </View>
  );
}

const useStyles = themed((colors) => ({
  stack: { gap: space.sm },
  block: { borderRadius: radius.card, backgroundColor: colors.line },
  list: { overflow: 'hidden', borderRadius: radius.card, backgroundColor: colors.card },
  divider: { height: 1, backgroundColor: colors.line },
  row: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md },
  circle: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.line },
  bars: { flex: 1, gap: space.sm },
  title: { width: '60%', height: 14, borderRadius: radius.pill, backgroundColor: colors.line },
  detail: { width: '40%', height: 12, borderRadius: radius.pill, backgroundColor: colors.line },
}));
