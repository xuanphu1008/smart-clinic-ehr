import { type ReactNode, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { colors, shadows } from '../theme';

type NameTagProps = {
  shakes: number;
  style: object;
  children: ReactNode;
};

export function NameTag({ shakes, style, children }: NameTagProps) {
  const reduced = useReducedMotion();
  const offset = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }] }));

  useEffect(() => {
    if (!shakes || reduced) return;
    offset.value = withSequence(
      ...[8, -8, 8, -8, 8, -8, 0].map((to) => withTiming(to, { duration: 40 })),
    );
  }, [shakes, reduced, offset]);

  return (
    <Animated.View
      layout={reduced ? undefined : LinearTransition.springify().duration(420).dampingRatio(0.85)}
      exiting={FadeOut.duration(200)}
      style={style}
    >
      <Animated.View style={[styles.tag, shakeStyle]}>
        <View style={styles.rivet} />
        {children}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  tag: {
    flexShrink: 1,
    flexGrow: 1,
    gap: 10,
    padding: 14,
    paddingTop: 28,
    borderRadius: 12,
    backgroundColor: colors.cognac,
    boxShadow: shadows.small,
  },
  rivet: {
    position: 'absolute',
    top: 9,
    alignSelf: 'center',
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: colors.brass,
    boxShadow: 'inset 0px 1px 1px rgba(255,240,215,0.45), 0px 1px 2px rgba(30,18,5,0.5)',
  },
});
