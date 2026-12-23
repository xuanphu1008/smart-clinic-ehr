import { Canvas, Path, Shadow } from '@shopify/react-native-skia';
import { StyleSheet } from 'react-native';

import { colors } from '../theme';

const TAIL = 'M 8 0 H 17 V 44 L 12.5 38 L 8 44 Z';

export function Ribbon() {
  return (
    <Canvas pointerEvents="none" style={styles.ribbon}>
      <Path path={TAIL} color={colors.ribbon}>
        <Shadow dx={2} dy={2} blur={2.5} color="rgba(30,40,34,0.28)" />
      </Path>
    </Canvas>
  );
}

const styles = StyleSheet.create({
  ribbon: { position: 'absolute', left: 40, bottom: -24, width: 28, height: 52 },
});
