import { type ReactNode, useEffect } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';

import { motion } from '../theme';

type StaggerProps = { index: number; active?: boolean; style?: StyleProp<ViewStyle>; children: ReactNode };

export function Stagger({ index, active = true, style, children }: StaggerProps) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(0);
  const animated = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: reduced ? 0 : (1 - progress.value) * 10 }],
  }));

  useEffect(() => {
    if (active) progress.value = withDelay(index * motion.stagger, withSpring(1, motion.quick));
  }, [active, index, progress]);

  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}
