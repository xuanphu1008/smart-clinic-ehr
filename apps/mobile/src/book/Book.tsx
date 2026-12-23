import { type ReactNode, useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import Animated, { type SharedValue, interpolate, useAnimatedStyle } from 'react-native-reanimated';

import { colors, fonts, shadows } from '../theme';
import { Clasp } from './Clasp';
import { Leather } from './Leather';

export const COVER_ANGLE = 105;
const FLIP_POINT = 90 / COVER_ANGLE;

type BookProps = {
  flip: SharedValue<number>;
  unlock: SharedValue<number>;
  pages: ReactNode;
  cover: ReactNode;
};

export function Book({ flip, unlock, pages, cover }: BookProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize({ width, height });
  };
  const coverStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 1200 }, { rotateY: `${-COVER_ANGLE * flip.value}deg` }],
  }));
  const insideStyle = useAnimatedStyle(() => ({ opacity: flip.value > FLIP_POINT ? 1 : 0 }));
  const sweepStyle = useAnimatedStyle(() => ({ opacity: interpolate(flip.value, [0, 0.35, 1], [0.45, 0.25, 0]) }));
  const ready = size.width > 0;

  return (
    <View style={styles.book} onLayout={onLayout}>
      <View style={styles.ribbon} />
      {[8, 6, 4, 2].map((offset) => (
        <View key={offset} style={[styles.sheet, { transform: [{ translateX: offset }, { translateY: offset }] }]} />
      ))}
      <View style={styles.page}>
        {pages}
        <Animated.View pointerEvents="none" style={[styles.sweep, sweepStyle]} />
      </View>
      <Animated.View style={[styles.cover, coverStyle]}>
        <View style={styles.leather}>{ready && <Leather width={size.width} height={size.height} />}</View>
        <View pointerEvents="none" style={styles.bevel} />
        <View style={styles.coverContent}>
          <Text style={styles.title}>Smart Clinic</Text>
          <Text style={styles.subtitle}>Sổ tay khám bệnh</Text>
          {cover}
        </View>
        {ready && <Clasp side="left" top={size.height * 0.24} open={unlock} />}
        {ready && <Clasp side="right" top={size.height * 0.24} open={unlock} />}
        <Animated.View pointerEvents="none" style={[styles.inside, insideStyle]} />
      </Animated.View>
    </View>
  );
}

const corners = { borderTopLeftRadius: 8, borderBottomLeftRadius: 8, borderTopRightRadius: 22, borderBottomRightRadius: 22 };

const styles = StyleSheet.create({
  book: { flex: 1 },
  ribbon: {
    position: 'absolute',
    left: 56,
    bottom: -30,
    width: 18,
    height: 60,
    backgroundColor: colors.error,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 9,
    boxShadow: shadows.raised,
  },
  sheet: {
    ...StyleSheet.absoluteFill,
    ...corners,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.paperEdge,
  },
  page: { ...StyleSheet.absoluteFill, ...corners, backgroundColor: colors.paper, overflow: 'hidden', boxShadow: shadows.book },
  sweep: { ...StyleSheet.absoluteFill, backgroundColor: '#3A2A18' },
  cover: { ...StyleSheet.absoluteFill, transformOrigin: 'left center' },
  leather: { ...StyleSheet.absoluteFill, ...corners, overflow: 'hidden' },
  bevel: { ...StyleSheet.absoluteFill, ...corners, boxShadow: shadows.bevel },
  coverContent: { flex: 1, paddingTop: 36, paddingBottom: 24, paddingLeft: 44, paddingRight: 30 },
  title: {
    fontFamily: fonts.accent,
    fontSize: 34,
    color: colors.green,
    textAlign: 'center',
    textShadowColor: 'rgba(255,255,255,0.85)',
    textShadowOffset: { width: 0, height: 1.5 },
    textShadowRadius: 1,
  },
  subtitle: { fontFamily: fonts.medium, fontSize: 16, color: colors.green, textAlign: 'center' },
  inside: { ...StyleSheet.absoluteFill, ...corners, backgroundColor: colors.paperEdge },
});
