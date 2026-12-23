import { Canvas, Group, LinearGradient, Path, Rect, Shadow, Text, useFont, vec } from '@shopify/react-native-skia';
import { StyleSheet } from 'react-native';
import { type SharedValue, useDerivedValue } from 'react-native-reanimated';

import { colors } from '../theme';

const SPINE = 20;
const INSET = 14;
const TITLE = 'Smart Clinic';
const TITLE_SIZE = 32;
const EMBLEM = 'M 26 1 A 25 25 0 1 1 25.9 1 M 11 27 H 19 L 23 18 L 29 35 L 33 27 H 41';
const PRESS_SHADE = 'rgba(0,0,0,0.45)';
const PRESS_LIGHT = 'rgba(255,255,255,0.16)';

type LeatherProps = {
  width: number;
  height: number;
  tiltX: SharedValue<number>;
  tiltY: SharedValue<number>;
};

export function Leather({ width, height, tiltX, tiltY }: LeatherProps) {
  const font = useFont(require('@expo-google-fonts/lora/600SemiBold/Lora_600SemiBold.ttf'), TITLE_SIZE);
  const center = SPINE + (width - SPINE) / 2;
  const emblemX = center - 26;
  const titleX = font ? center - font.measureText(TITLE).width / 2 : 0;
  const titleY = height * 0.2 + 76 + TITLE_SIZE;
  const inner = SPINE + INSET;
  const debossWidth = width - inner - INSET;
  const deboss = `M ${inner + 6} ${INSET} h ${debossWidth - 12} q 6 0 6 6 v ${height - INSET * 2 - 12} q 0 6 -6 6 h ${12 - debossWidth} q -6 0 -6 -6 v ${12 + INSET * 2 - height} q 0 -6 6 -6 z`;
  const lightEdge = `M 0.7 ${height - 4} V 4 Q 0.7 0.7 4 0.7 H ${width - 14} Q ${width - 0.7} 0.7 ${width - 0.7} 14`;
  const darkEdge = `M ${width - 0.7} 14 V ${height - 14} Q ${width - 0.7} ${height - 0.7} ${width - 14} ${height - 0.7} H 4`;
  const sheen = useDerivedValue(() => [{ translateX: tiltX.value * width * 0.22 }, { translateY: tiltY.value * height * 0.14 }]);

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
      <Rect x={SPINE - 3} y={0} width={8} height={height}>
        <LinearGradient
          start={vec(SPINE - 3, 0)}
          end={vec(SPINE + 5, 0)}
          colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.34)', 'rgba(0,0,0,0.16)', 'rgba(0,0,0,0)']}
          positions={[0, 0.35, 0.65, 1]}
        />
      </Rect>
      <Rect x={SPINE + 4} y={0} width={1} height={height} color="rgba(255,255,255,0.14)" />
      <Path path={deboss} style="stroke" strokeWidth={1} color="rgba(0,0,0,0.16)" />
      <Group transform={[{ translateY: 1 }]}>
        <Path path={deboss} style="stroke" strokeWidth={1} color="rgba(255,255,255,0.08)" />
      </Group>
      <Group transform={[{ translateX: emblemX }, { translateY: height * 0.2 + 0.9 }]}>
        <Path path={EMBLEM} style="stroke" strokeWidth={1.4} strokeCap="round" strokeJoin="round" color={PRESS_LIGHT} />
      </Group>
      <Group transform={[{ translateX: emblemX }, { translateY: height * 0.2 }]}>
        <Path path={EMBLEM} style="stroke" strokeWidth={1.4} strokeCap="round" strokeJoin="round" color={colors.onCover}>
          <Shadow dx={0} dy={0.6} blur={0.4} color={PRESS_SHADE} inner />
        </Path>
      </Group>
      {font && (
        <>
          <Text x={titleX} y={titleY + 1} text={TITLE} font={font} color={PRESS_LIGHT} />
          <Text x={titleX} y={titleY} text={TITLE} font={font} color={colors.onCover}>
            <Shadow dx={0} dy={1} blur={0.8} color={PRESS_SHADE} inner />
          </Text>
        </>
      )}
      <Group transform={sheen}>
        <Rect x={-width} y={-height} width={width * 3} height={height * 3}>
          <LinearGradient
            start={vec(width * 0.05, height * 0.1)}
            end={vec(width * 0.95, height * 0.6)}
            colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.06)', 'rgba(255,255,255,0)']}
          />
        </Rect>
      </Group>
      <Path path={lightEdge} style="stroke" strokeWidth={1} color="rgba(255,255,255,0.22)" />
      <Path path={darkEdge} style="stroke" strokeWidth={1.4} color="rgba(0,0,0,0.26)" />
    </Canvas>
  );
}
