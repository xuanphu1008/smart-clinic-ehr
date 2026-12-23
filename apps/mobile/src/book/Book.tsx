import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { type SharedValue, interpolate, useAnimatedStyle } from 'react-native-reanimated';

import { colors, fonts, shadows } from '../theme';
import { Clasp } from './Clasp';
import { Leather } from './Leather';

export const COVER_ANGLE = 105;
const FLIP_POINT = 90 / COVER_ANGLE;

type BookProps = {
  width: number;
  height: number;
  flip: SharedValue<number>;
  unlock: SharedValue<number>;
  pages: ReactNode;
};

export function Book({ width, height, flip, unlock, pages }: BookProps) {
  const coverStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 1400 }, { rotateY: `${-COVER_ANGLE * flip.value}deg` }],
  }));
  const insideStyle = useAnimatedStyle(() => ({ opacity: flip.value > FLIP_POINT ? 1 : 0 }));
  const sweepStyle = useAnimatedStyle(() => ({ opacity: interpolate(flip.value, [0, 0.35, 1], [0.3, 0.16, 0]) }));

  return (
    <View style={{ width, height }}>
      <View style={styles.ribbon} />
      {[3, 1.5].map((offset) => (
        <View key={offset} style={[styles.sheet, { transform: [{ translateX: offset }, { translateY: offset }] }]} />
      ))}
      <View style={styles.page}>
        {pages}
        <Animated.View pointerEvents="none" style={[styles.sweep, sweepStyle]} />
      </View>
      <Animated.View style={[styles.cover, coverStyle]}>
        <View style={styles.leather}>
          <Leather width={width} height={height} />
        </View>
        <View style={[styles.lettering, { top: height * 0.2 + 76 }]}>
          <Text allowFontScaling={false} style={styles.title}>
            Smart Clinic
          </Text>
          <Text allowFontScaling={false} style={styles.subtitle}>
            SỔ TAY KHÁM BỆNH
          </Text>
        </View>
        <Clasp top={height / 2 + 40} open={unlock} />
        <Animated.View pointerEvents="none" style={[styles.inside, insideStyle]} />
      </Animated.View>
    </View>
  );
}

const corners = { borderTopLeftRadius: 4, borderBottomLeftRadius: 4, borderTopRightRadius: 14, borderBottomRightRadius: 14 };

const styles = StyleSheet.create({
  ribbon: {
    position: 'absolute',
    left: 48,
    bottom: -22,
    width: 9,
    height: 44,
    backgroundColor: colors.ribbon,
    borderBottomLeftRadius: 1,
    borderBottomRightRadius: 5,
  },
  sheet: { ...StyleSheet.absoluteFill, ...corners, backgroundColor: colors.paperEdge, borderWidth: 0.5, borderColor: '#D8D1C0' },
  page: { ...StyleSheet.absoluteFill, ...corners, backgroundColor: colors.paper, overflow: 'hidden', boxShadow: shadows.book },
  sweep: { ...StyleSheet.absoluteFill, backgroundColor: colors.ink },
  cover: { ...StyleSheet.absoluteFill, transformOrigin: 'left center' },
  leather: { ...StyleSheet.absoluteFill, ...corners, overflow: 'hidden' },
  lettering: { position: 'absolute', left: 20, right: 0, alignItems: 'center', gap: 10 },
  title: {
    fontFamily: fonts.display,
    fontSize: 32,
    color: colors.onCover,
    textShadowColor: 'rgba(0,0,0,0.30)',
    textShadowOffset: { width: 0, height: -0.7 },
    textShadowRadius: 0.5,
  },
  subtitle: { fontFamily: fonts.medium, fontSize: 13, letterSpacing: 3, color: colors.onCover },
  inside: { ...StyleSheet.absoluteFill, ...corners, backgroundColor: colors.paperEdge },
});
