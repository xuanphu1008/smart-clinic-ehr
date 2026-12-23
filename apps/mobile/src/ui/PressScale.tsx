import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { motion } from '../theme';

type PressScaleProps = Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle> };

export function PressScale({ style, children, ...props }: PressScaleProps) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View style={animated}>
      <Pressable
        accessibilityRole="button"
        {...props}
        onPressIn={() => {
          if (!reduced) scale.value = withSpring(0.97, motion.quick);
        }}
        onPressOut={() => {
          scale.value = withSpring(1, motion.quick);
        }}
        style={style}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
