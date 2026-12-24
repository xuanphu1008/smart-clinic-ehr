import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { radius, space } from '../theme';
import { themed } from '../themed';

export function Skeleton({ label, height, count = 1 }: { label: string; height: number; count?: number }) {
  const styles = useStyles();
  const reduced = useReducedMotion();
  const opacity = useSharedValue(1);
  const pulse = useAnimatedStyle(() => ({ opacity: opacity.value }));

  useEffect(() => {
    if (!reduced) opacity.value = withRepeat(withTiming(0.45, { duration: 1100 }), -1, true);
    return () => cancelAnimation(opacity);
  }, [reduced, opacity]);

  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label}>
      <Animated.View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.stack, pulse]}>
        {Array.from({ length: count }, (_, index) => (
          <View key={index} style={[styles.block, { height }]} />
        ))}
      </Animated.View>
    </View>
  );
}

const useStyles = themed((colors) => ({
  stack: { gap: space.sm },
  block: { borderRadius: radius.card, backgroundColor: colors.line },
}));
