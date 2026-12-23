import { Canvas, Group, LinearGradient, Path, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { StyleSheet } from 'react-native';

import { colors } from '../theme';

const SPINE = 20;
const INSET = 14;
const EMBLEM = 'M 26 1 A 25 25 0 1 1 25.9 1 M 11 27 H 19 L 23 18 L 29 35 L 33 27 H 41';

export function Leather({ width, height }: { width: number; height: number }) {
  const emblemX = SPINE + (width - SPINE) / 2 - 26;

  return (
    <Canvas style={StyleSheet.absoluteFill}>
      <Rect x={0} y={0} width={width} height={height}>
        <LinearGradient
          start={vec(0, 0)}
          end={vec(width, height)}
          colors={[colors.coverLight, colors.cover, colors.coverDark]}
        />
      </Rect>
      <Rect x={0} y={0} width={SPINE} height={height} color={colors.spine} />
      <Rect x={SPINE} y={0} width={1} height={height} color="rgba(0,0,0,0.22)" />
      <Rect x={SPINE + 1} y={0} width={1} height={height} color="rgba(255,255,255,0.10)" />
      <RoundedRect
        x={SPINE + INSET}
        y={INSET + 1}
        width={width - SPINE - INSET * 2}
        height={height - INSET * 2}
        r={6}
        style="stroke"
        strokeWidth={1}
        color="rgba(255,255,255,0.08)"
      />
      <RoundedRect
        x={SPINE + INSET}
        y={INSET}
        width={width - SPINE - INSET * 2}
        height={height - INSET * 2}
        r={6}
        style="stroke"
        strokeWidth={1}
        color="rgba(0,0,0,0.15)"
      />
      <Group transform={[{ translateX: emblemX }, { translateY: height * 0.2 }]}>
        <Path path={EMBLEM} style="stroke" strokeWidth={1.4} strokeCap="round" strokeJoin="round" color={colors.onCover} />
      </Group>
    </Canvas>
  );
}
