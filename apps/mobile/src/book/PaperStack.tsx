import { Canvas, RoundedRect } from '@shopify/react-native-skia';
import { StyleSheet } from 'react-native';

import { colors } from '../theme';

const DEPTH = 4;

export function PaperStack({ width, height }: { width: number; height: number }) {
  return (
    <Canvas pointerEvents="none" style={styles.stack}>
      <RoundedRect x={DEPTH} y={DEPTH} width={width} height={height} r={14} color={colors.paperEdge} />
      {[DEPTH, 3, 2, 1].map((offset) => (
        <RoundedRect
          key={offset}
          x={offset}
          y={offset}
          width={width}
          height={height}
          r={14}
          style="stroke"
          strokeWidth={0.5}
          color={colors.paperLine}
        />
      ))}
    </Canvas>
  );
}

const styles = StyleSheet.create({
  stack: { position: 'absolute', left: 0, top: 0, right: -DEPTH - 1, bottom: -DEPTH - 1 },
});
