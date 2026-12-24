import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, StyleSheet, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { motion } from '../theme';
import { useColors } from '../themed';

type PressScaleProps = Omit<PressableProps, 'style' | 'children'> & { style?: StyleProp<ViewStyle>; layer?: string; still?: boolean; children: ReactNode };

export function PressScale({ style, layer, still, children, ...props }: PressScaleProps) {
  const colors = useColors();
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const pressed = useSharedValue(0);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const shade = useAnimatedStyle(() => ({ opacity: pressed.value * 0.1 }));
  const { borderRadius } = StyleSheet.flatten(style) ?? {};

  return (
    <Animated.View style={animated}>
      <Pressable
        accessibilityRole="button"
        {...props}
        onPressIn={() => {
          pressed.value = withTiming(1, { duration: 50 });
          if (!reduced && !still) scale.value = withSpring(0.985, motion.quick);
        }}
        onPressOut={() => {
          pressed.value = withTiming(0, { duration: 160 });
          scale.value = withSpring(1, motion.quick);
        }}
        style={style}
      >
        {children}
        <Animated.View style={[styles.shade, { borderRadius, backgroundColor: layer ?? colors.ink }, shade]} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  shade: { ...StyleSheet.absoluteFill, pointerEvents: 'none' },
});
