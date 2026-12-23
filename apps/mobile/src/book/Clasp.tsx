import {
  Canvas,
  Circle,
  DashPathEffect,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Shadow,
  vec,
} from '@shopify/react-native-skia';
import { StyleSheet } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { colors } from '../theme';

const WIDTH = 78;
const HEIGHT = 46;
const BLEED = 10;
const OVERHANG = 16;

function strapPath(side: 'left' | 'right', inset: number) {
  const top = BLEED + inset;
  const bottom = BLEED + HEIGHT - inset;
  const radius = (bottom - top) / 2;
  const flat = side === 'left' ? BLEED + inset : BLEED + WIDTH - inset;
  const round = side === 'left' ? BLEED + WIDTH - inset - radius : BLEED + inset + radius;
  const corner = side === 'left' ? 5 : -5;
  const sweep = side === 'left' ? 1 : 0;
  return `M ${flat + corner} ${top} H ${round} A ${radius} ${radius} 0 0 ${sweep} ${round} ${bottom} H ${flat + corner} Q ${flat} ${bottom} ${flat} ${bottom - 5} V ${top + 5} Q ${flat} ${top} ${flat + corner} ${top} Z`;
}

export function Clasp({ side, top, open }: { side: 'left' | 'right'; top: number; open: SharedValue<number> }) {
  const direction = side === 'left' ? -1 : 1;
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: 1 - open.value * 0.9,
    transform: [{ translateX: direction * open.value * 34 }],
  }));
  const foldX = side === 'left' ? BLEED + OVERHANG : BLEED + WIDTH - OVERHANG;
  const snapX = side === 'left' ? BLEED + WIDTH - 23 : BLEED + 23;
  const snapY = BLEED + HEIGHT / 2;

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.clasp, { top: top - BLEED, [side]: -OVERHANG - BLEED }, animatedStyle]}
    >
      <Canvas style={StyleSheet.absoluteFill}>
        <Path path={strapPath(side, 0)}>
          <LinearGradient
            start={vec(0, BLEED)}
            end={vec(0, BLEED + HEIGHT)}
            colors={['#A87C54', colors.strap, colors.strapShade]}
          />
          <Shadow dx={0} dy={4} blur={4} color="rgba(40,25,10,0.45)" />
        </Path>
        <Path path={strapPath(side, 5)} style="stroke" strokeWidth={1.3} color="#EAD9BD">
          <DashPathEffect intervals={[4, 3]} />
        </Path>
        <Rect x={foldX - 5} y={BLEED} width={10} height={HEIGHT}>
          <LinearGradient
            start={vec(foldX - 5, 0)}
            end={vec(foldX + 5, 0)}
            colors={['rgba(30,15,5,0)', 'rgba(30,15,5,0.45)', 'rgba(255,235,205,0.4)', 'rgba(255,235,205,0)']}
          />
        </Rect>
        <Circle cx={snapX} cy={snapY} r={13}>
          <RadialGradient
            c={vec(snapX - 4, snapY - 5)}
            r={19}
            colors={[colors.copperLight, colors.copper, colors.copperDark]}
          />
          <Shadow dx={0} dy={2} blur={2} color="rgba(30,18,5,0.55)" />
        </Circle>
        <Circle cx={snapX} cy={snapY} r={6.5} style="stroke" strokeWidth={1.4} color={colors.copperDark} />
        <Circle cx={snapX - 4} cy={snapY - 5} r={2.6} color="rgba(255,255,255,0.85)" />
      </Canvas>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  clasp: { position: 'absolute', width: WIDTH + BLEED * 2, height: HEIGHT + BLEED * 2 },
});
