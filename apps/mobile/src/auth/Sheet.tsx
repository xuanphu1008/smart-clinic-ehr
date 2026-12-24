import { type ReactNode, useEffect } from 'react';
import Animated, {
  Easing,
  FadeOutDown,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { motion, radius } from '../theme';
import { themed } from '../themed';

export function Sheet({ shakes, children }: { shakes: number; children: ReactNode }) {
  const styles = useStyles();
  const reduced = useReducedMotion();
  const progress = useSharedValue(0);
  const offset = useSharedValue(0);
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, progress.value * 3),
    transform: [{ translateX: offset.value }, { translateY: reduced ? 0 : (1 - progress.value) * 180 }],
  }));

  useEffect(() => {
    progress.value = withTiming(1, { duration: 420, easing: Easing.bezier(...motion.curve), reduceMotion: ReduceMotion.Never });
  }, [progress]);

  useEffect(() => {
    if (!shakes || reduced) return;
    offset.value = withSequence(...[6, -6, 6, -6, 0].map((to) => withTiming(to, { duration: 48 })));
  }, [shakes, reduced, offset]);

  return (
    <Animated.View exiting={FadeOutDown.duration(200)} style={styles.frame}>
      <Animated.View style={[styles.sheet, style]}>
        {children}
      </Animated.View>
    </Animated.View>
  );
}

const useStyles = themed((colors) => ({
  frame: { alignSelf: 'stretch', flexShrink: 1, marginHorizontal: 12, marginTop: 24, marginBottom: 12 },
  sheet: {
    flexShrink: 1,
    overflow: 'hidden',
    borderRadius: radius.card,
    backgroundColor: colors.card,
  },
}));
