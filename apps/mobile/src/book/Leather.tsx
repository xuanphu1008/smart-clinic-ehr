import {
  Canvas,
  DashPathEffect,
  FractalNoise,
  Group,
  LinearGradient,
  Rect,
  RoundedRect,
  vec,
} from '@shopify/react-native-skia';
import { StyleSheet } from 'react-native';

import { colors } from '../theme';

const SPINE = 26;
const INSET = 12;

export function Leather({ width, height }: { width: number; height: number }) {
  return (
    <Canvas style={StyleSheet.absoluteFill}>
      <Rect x={0} y={0} width={width} height={height}>
        <LinearGradient start={vec(0, 0)} end={vec(width, height)} colors={['#DCEBE1', colors.cover, colors.coverShade]} />
      </Rect>
      <Group opacity={0.16} blendMode="multiply">
        <Rect x={0} y={0} width={width} height={height}>
          <FractalNoise freqX={0.55} freqY={0.55} octaves={3} />
        </Rect>
      </Group>
      <Rect x={0} y={0} width={SPINE} height={height}>
        <LinearGradient
          start={vec(0, 0)}
          end={vec(SPINE, 0)}
          colors={['rgba(30,60,45,0.28)', 'rgba(30,60,45,0.04)', 'rgba(30,60,45,0.36)', 'rgba(255,255,255,0.6)']}
          positions={[0, 0.45, 0.82, 1]}
        />
      </Rect>
      <Stitch x={SPINE + INSET} y={INSET} width={width - SPINE - INSET * 2} height={height - INSET * 2} />
    </Canvas>
  );
}

function Stitch(rect: { x: number; y: number; width: number; height: number }) {
  return (
    <>
      <RoundedRect {...rect} y={rect.y + 1} r={14} style="stroke" strokeWidth={1.5} color="rgba(255,255,255,0.75)">
        <DashPathEffect intervals={[7, 5]} />
      </RoundedRect>
      <RoundedRect {...rect} r={14} style="stroke" strokeWidth={1.5} color={colors.stitch}>
        <DashPathEffect intervals={[7, 5]} />
      </RoundedRect>
    </>
  );
}
