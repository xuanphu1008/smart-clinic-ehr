import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withTiming, ZoomIn } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { motion } from '../theme';
import { useColors } from '../themed';
import { PATHS } from './Icon';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const LENGTH = 24;

export function Tick({ size = 28, delay = 0 }: { size?: number; delay?: number }) {
  const colors = useColors();
  const reduced = useReducedMotion();
  const offset = useSharedValue(reduced ? 0 : LENGTH);
  const stroke = useAnimatedProps(() => ({ strokeDashoffset: offset.value }));

  useEffect(() => {
    offset.value = reduced ? 0 : withDelay(delay, withTiming(0, { duration: motion.enter }));
  }, [reduced, delay, offset]);

  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View
        entering={ZoomIn.duration(motion.fade).delay(delay)}
        style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary }}
      >
        <Svg width={size / 2} height={size / 2} viewBox="0 0 24 24">
          <AnimatedPath
            d={PATHS.check}
            animatedProps={stroke}
            fill="none"
            stroke={colors.onPrimary}
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={[LENGTH, LENGTH]}
          />
        </Svg>
      </Animated.View>
    </View>
  );
}
