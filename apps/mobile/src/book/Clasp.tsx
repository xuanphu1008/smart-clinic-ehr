import { Canvas, Circle, Group, Line, LinearGradient, Path, Shadow, rect, rrect, vec } from '@shopify/react-native-skia';
import { StyleSheet } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { colors } from '../theme';

const WIDTH = 48;
const HEIGHT = 28;
const BLEED = 8;
const OVERHANG = 9;
const FOLD = BLEED + WIDTH - OVERHANG;
const SNAP = { x: BLEED + 14, y: BLEED + HEIGHT / 2, r: 6 };
const STRAP = `M ${BLEED + WIDTH - 4} ${BLEED} H ${BLEED + 14} A 14 14 0 0 0 ${BLEED + 14} ${BLEED + HEIGHT} H ${BLEED + WIDTH - 4} Q ${BLEED + WIDTH} ${BLEED + HEIGHT} ${BLEED + WIDTH} ${BLEED + HEIGHT - 4} V ${BLEED + 4} Q ${BLEED + WIDTH} ${BLEED} ${BLEED + WIDTH - 4} ${BLEED} Z`;

export function Clasp({ top, open }: { top: number; open: SharedValue<number> }) {
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: 1 - open.value,
    transform: [{ translateX: open.value * 18 }],
  }));

  return (
    <Animated.View pointerEvents="none" style={[styles.clasp, { top: top - HEIGHT / 2 - BLEED }, animatedStyle]}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Path path={STRAP} color={colors.cognac}>
          <Shadow dx={1} dy={2} blur={3} color="rgba(20,28,23,0.30)" />
        </Path>
        <Line p1={vec(BLEED + 12, BLEED + 1)} p2={vec(BLEED + WIDTH - 4, BLEED + 1)} strokeWidth={1} color="rgba(255,240,220,0.22)" />
        <Line p1={vec(FOLD, BLEED)} p2={vec(FOLD, BLEED + HEIGHT)} strokeWidth={1} color="rgba(30,18,8,0.30)" />
        <Circle cx={SNAP.x} cy={SNAP.y} r={SNAP.r}>
          <LinearGradient
            start={vec(SNAP.x - SNAP.r, SNAP.y - SNAP.r)}
            end={vec(SNAP.x + SNAP.r, SNAP.y + SNAP.r)}
            colors={[colors.brassLight, colors.brass, colors.brassDark]}
          />
          <Shadow dx={0.5} dy={1} blur={1.5} color="rgba(30,18,5,0.40)" />
        </Circle>
        <Group clip={rrect(rect(SNAP.x - SNAP.r, SNAP.y - SNAP.r, SNAP.r * 2, SNAP.r * 2), SNAP.r, SNAP.r)}>
          {[-3, -1, 1, 3].map((offset) => (
            <Line
              key={offset}
              p1={vec(SNAP.x - SNAP.r, SNAP.y + offset)}
              p2={vec(SNAP.x + SNAP.r, SNAP.y + offset)}
              strokeWidth={0.5}
              color="rgba(255,255,255,0.16)"
            />
          ))}
        </Group>
      </Canvas>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  clasp: { position: 'absolute', right: -OVERHANG - BLEED, width: WIDTH + BLEED * 2, height: HEIGHT + BLEED * 2 },
});
