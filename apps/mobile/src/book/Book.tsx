import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Extrapolation, type SharedValue, interpolate, useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';

import { colors, fonts, shadows } from '../theme';
import { Clasp } from './Clasp';
import { Leather } from './Leather';
import { Paper } from './Paper';
import { PaperStack } from './PaperStack';
import { Ribbon } from './Ribbon';

const COVER_ANGLE = 180;
const SHIFT = 8;
const LIFT = 0.015;
const AMBIENT_TRAVEL = 3;
const PERSPECTIVE = 1400;

type BookProps = {
  width: number;
  height: number;
  open: boolean;
  flip: SharedValue<number>;
  unlock: SharedValue<number>;
  tiltX: SharedValue<number>;
  tiltY: SharedValue<number>;
  pages: ReactNode;
};

export function Book({ width, height, open, flip, unlock, tiltX, tiltY, pages }: BookProps) {
  const reduced = useReducedMotion();
  const frameStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: reduced ? 0 : Math.sin(Math.PI * flip.value) * SHIFT }],
  }));
  const ambientStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -tiltX.value * AMBIENT_TRAVEL }, { translateY: -tiltY.value * AMBIENT_TRAVEL }],
  }));
  const coverStyle = useAnimatedStyle(() => {
    if (reduced) return { opacity: 1 - flip.value };
    const angle = COVER_ANGLE * flip.value;
    return {
      opacity: interpolate(angle, [90, 110], [1, 0], Extrapolation.CLAMP),
      transform: [{ perspective: PERSPECTIVE }, { rotateY: `${-angle}deg` }, { scale: 1 + LIFT * Math.sin(Math.PI * flip.value) }],
    };
  });
  const frontStyle = useAnimatedStyle(() => ({ opacity: !reduced && flip.value > 0.5 ? 0 : 1 }));
  const insideStyle = useAnimatedStyle(() => ({ opacity: !reduced && flip.value > 0.5 ? 1 : 0 }));
  const boardStyle = useAnimatedStyle(() => ({ opacity: interpolate(flip.value, [0, 0.2], [0, 1], Extrapolation.CLAMP) }));
  const sweepStyle = useAnimatedStyle(() => {
    const angle = Math.PI * flip.value;
    const edge = (width * Math.cos(angle) * PERSPECTIVE) / (PERSPECTIVE - width * Math.sin(angle));
    return {
      opacity: reduced ? 0 : interpolate(flip.value, [0, 0.06, 0.38, 0.5], [0, 1, 0.8, 0], Extrapolation.CLAMP),
      transform: [{ translateX: edge - 10 }],
    };
  });

  return (
    <Animated.View style={[{ width, height }, frameStyle]}>
      <Animated.View style={[styles.ambient, ambientStyle]} />
      <Animated.View style={[styles.board, boardStyle]} />
      <Ribbon />
      <View style={styles.contact} />
      <PaperStack width={width} height={height} />
      <View style={styles.page}>
        <Paper width={width} height={height} />
        {pages}
        <Animated.View pointerEvents="none" style={[styles.sweep, sweepStyle]} />
      </View>
      <Animated.View
        pointerEvents="none"
        accessible={!open}
        accessibilityLabel="Smart Clinic, Sổ tay khám bệnh"
        importantForAccessibility={open ? 'no-hide-descendants' : 'yes'}
        style={[styles.cover, coverStyle]}
      >
        <Animated.View style={[StyleSheet.absoluteFill, frontStyle]}>
          <View style={styles.leather}>
            <Leather width={width} height={height} tiltX={tiltX} tiltY={tiltY} />
          </View>
          <Text allowFontScaling={false} style={[styles.subtitle, { top: height * 0.2 + 127 }]}>
            SỔ TAY KHÁM BỆNH
          </Text>
          <Clasp top={height / 2 + 40} open={unlock} tiltX={tiltX} />
        </Animated.View>
        <Animated.View pointerEvents="none" style={[styles.inside, insideStyle]} />
      </Animated.View>
    </Animated.View>
  );
}

const corners = { borderTopLeftRadius: 4, borderBottomLeftRadius: 4, borderTopRightRadius: 14, borderBottomRightRadius: 14 };

const styles = StyleSheet.create({
  ambient: { ...StyleSheet.absoluteFill, ...corners, boxShadow: shadows.ambient },
  board: {
    position: 'absolute',
    left: -3,
    top: -4,
    right: -9,
    bottom: -9,
    borderTopLeftRadius: 6,
    borderBottomLeftRadius: 6,
    borderTopRightRadius: 18,
    borderBottomRightRadius: 18,
    backgroundColor: colors.cover,
    boxShadow: shadows.contact,
  },
  contact: { ...StyleSheet.absoluteFill, ...corners, boxShadow: shadows.contact },
  page: { ...StyleSheet.absoluteFill, ...corners, backgroundColor: colors.paper, overflow: 'hidden' },
  sweep: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 96,
    experimental_backgroundImage: 'linear-gradient(90deg, rgba(30,40,34,0.34), rgba(30,40,34,0.12) 40%, rgba(30,40,34,0))',
  },
  cover: { ...StyleSheet.absoluteFill, transformOrigin: 'left center' },
  leather: { ...StyleSheet.absoluteFill, ...corners, overflow: 'hidden' },
  subtitle: {
    position: 'absolute',
    left: 20,
    right: 0,
    textAlign: 'center',
    fontFamily: fonts.medium,
    fontSize: 13,
    letterSpacing: 3,
    color: colors.onCover,
  },
  inside: { ...StyleSheet.absoluteFill, ...corners, backgroundColor: colors.spine },
});
