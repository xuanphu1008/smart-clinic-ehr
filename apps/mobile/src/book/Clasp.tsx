import { Canvas, Circle, Group, Line, LinearGradient, Path, RadialGradient, Rect, Shadow, rect, rrect, vec } from '@shopify/react-native-skia';
import { StyleSheet } from 'react-native';
import Animated, { Extrapolation, type SharedValue, interpolate, useAnimatedStyle, useDerivedValue, useReducedMotion } from 'react-native-reanimated';

import { colors } from '../theme';

const WIDTH = 48;
const HEIGHT = 28;
const BLEED = 10;
const OVERHANG = 9;
const FOLD = BLEED + WIDTH - OVERHANG;
const SNAP = { x: BLEED + 14, y: BLEED + HEIGHT / 2, r: 6 };
const SNAP_CLIP = rrect(rect(SNAP.x - SNAP.r, SNAP.y - SNAP.r, SNAP.r * 2, SNAP.r * 2), SNAP.r, SNAP.r);
const STRAP = `M ${BLEED + WIDTH - 4} ${BLEED} H ${BLEED + 14} A 14 14 0 0 0 ${BLEED + 14} ${BLEED + HEIGHT} H ${BLEED + WIDTH - 4} Q ${BLEED + WIDTH} ${BLEED + HEIGHT} ${BLEED + WIDTH} ${BLEED + HEIGHT - 4} V ${BLEED + 4} Q ${BLEED + WIDTH} ${BLEED} ${BLEED + WIDTH - 4} ${BLEED} Z`;

export function Clasp({ top, open, tiltX }: { top: number; open: SharedValue<number>; tiltX: SharedValue<number> }) {
  const reduced = useReducedMotion();
  const glint = useDerivedValue(() => [{ translateX: tiltX.value * 3 }]);
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(open.value, [reduced ? 0 : 0.6, 1], [1, 0], Extrapolation.CLAMP),
    transform: [
      { perspective: 500 },
      { translateX: reduced ? 0 : open.value * 6 },
      { rotateY: `${reduced ? 0 : open.value * 62}deg` },
    ],
  }));

  return (
    <Animated.View pointerEvents="none" style={[styles.clasp, { top: top - HEIGHT / 2 - BLEED }, animatedStyle]}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Path path={STRAP} color={colors.cognac}>
          <Shadow dx={1.5} dy={3} blur={3} color="rgba(12,20,15,0.42)" />
        </Path>
        <Group clip={STRAP}>
          <Rect x={FOLD - 3} y={BLEED} width={OVERHANG + 3} height={HEIGHT}>
            <LinearGradient
              start={vec(FOLD - 3, 0)}
              end={vec(BLEED + WIDTH, 0)}
              colors={['rgba(30,16,6,0)', 'rgba(30,16,6,0.14)', 'rgba(30,16,6,0.42)']}
            />
          </Rect>
        </Group>
        <Line p1={vec(BLEED + 12, BLEED + 1)} p2={vec(FOLD, BLEED + 1)} strokeWidth={1} color="rgba(255,240,220,0.26)" />
        <Line p1={vec(FOLD, BLEED)} p2={vec(FOLD, BLEED + HEIGHT)} strokeWidth={1} color="rgba(30,18,8,0.34)" />
        <Circle cx={SNAP.x} cy={SNAP.y} r={SNAP.r + 2}>
          <LinearGradient
            start={vec(SNAP.x, SNAP.y - SNAP.r - 2)}
            end={vec(SNAP.x, SNAP.y + SNAP.r + 2)}
            colors={['rgba(25,13,4,0.55)', 'rgba(25,13,4,0.12)', 'rgba(255,236,210,0.28)']}
          />
        </Circle>
        <Circle cx={SNAP.x} cy={SNAP.y} r={SNAP.r}>
          <LinearGradient
            start={vec(SNAP.x - SNAP.r, SNAP.y - SNAP.r)}
            end={vec(SNAP.x + SNAP.r, SNAP.y + SNAP.r)}
            colors={[colors.brassLight, colors.brass, colors.brassDark]}
          />
          <Shadow dx={0.5} dy={1} blur={1.5} color="rgba(30,18,5,0.45)" />
        </Circle>
        <Group clip={SNAP_CLIP}>
          {[-3, -1, 1, 3].map((offset) => (
            <Line
              key={offset}
              p1={vec(SNAP.x - SNAP.r, SNAP.y + offset)}
              p2={vec(SNAP.x + SNAP.r, SNAP.y + offset)}
              strokeWidth={0.5}
              color="rgba(255,255,255,0.16)"
            />
          ))}
          <Group transform={glint}>
            <Circle cx={SNAP.x - 2} cy={SNAP.y - 2} r={5}>
              <RadialGradient c={vec(SNAP.x - 2, SNAP.y - 2)} r={5} colors={['rgba(255,246,222,0.45)', 'rgba(255,246,222,0)']} />
            </Circle>
          </Group>
        </Group>
      </Canvas>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  clasp: {
    position: 'absolute',
    right: -OVERHANG - BLEED,
    width: WIDTH + BLEED * 2,
    height: HEIGHT + BLEED * 2,
    transformOrigin: `${FOLD}px center`,
  },
});
