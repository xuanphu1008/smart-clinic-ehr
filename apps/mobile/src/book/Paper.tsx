import { Canvas, LinearGradient, Points, Rect, vec } from '@shopify/react-native-skia';
import { StyleSheet } from 'react-native';

const DOT_GAP = 18;
const GUTTER = 30;

export function Paper({ width, height }: { width: number; height: number }) {
  const columns = Math.floor((width - GUTTER) / DOT_GAP);
  const rows = Math.floor(height / DOT_GAP) - 1;
  const dots = Array.from({ length: columns * rows }, (_, index) =>
    vec(GUTTER + (index % columns) * DOT_GAP, DOT_GAP + Math.floor(index / columns) * DOT_GAP),
  );

  return (
    <Canvas style={StyleSheet.absoluteFill}>
      <Points points={dots} mode="points" style="stroke" strokeWidth={1.6} strokeCap="round" color="rgba(31,45,39,0.14)" />
      <Rect x={0} y={0} width={GUTTER} height={height}>
        <LinearGradient
          start={vec(0, 0)}
          end={vec(GUTTER, 0)}
          colors={['rgba(30,40,34,0.17)', 'rgba(30,40,34,0.075)', 'rgba(30,40,34,0.025)', 'rgba(30,40,34,0)']}
          positions={[0, 0.22, 0.55, 1]}
        />
      </Rect>
    </Canvas>
  );
}
