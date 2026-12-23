import { BeVietnamPro_400Regular, BeVietnamPro_500Medium, BeVietnamPro_600SemiBold } from '@expo-google-fonts/be-vietnam-pro';
import { Lora_600SemiBold } from '@expo-google-fonts/lora';
import { useFonts } from 'expo-font';
import * as Haptics from 'expo-haptics';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Easing, ReduceMotion, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Book } from './src/book/Book';
import { useTilt } from './src/book/useTilt';
import { colors, fonts, shadows } from './src/theme';

const WIDTH_SHARE = 0.79;
const ASPECT = 0.72;
const RESERVED_HEIGHT = 240;
const CLASP_MS = 200;
const FLIP_MS = 750;
const FADE_MS = 200;

function tap() {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export default function App() {
  const [loaded] = useFonts({ BeVietnamPro_400Regular, BeVietnamPro_500Medium, BeVietnamPro_600SemiBold, Lora_600SemiBold });
  const [open, setOpen] = useState(false);
  const window = useWindowDimensions();
  const flip = useSharedValue(0);
  const unlock = useSharedValue(0);
  const reduced = useReducedMotion();
  const tilt = useTilt();
  const width = Math.min(window.width * WIDTH_SHARE, (window.height - RESERVED_HEIGHT) * ASPECT);
  const height = width / ASPECT;

  function toggle() {
    const next = open ? 0 : 1;
    setOpen(!open);
    if (reduced) {
      const fade = { duration: FADE_MS, reduceMotion: ReduceMotion.Never };
      unlock.value = withTiming(next, fade);
      flip.value = withTiming(next, fade);
      tap();
      return;
    }
    const flipTiming = withTiming(next, { duration: FLIP_MS, easing: Easing.inOut(Easing.cubic) });
    const claspConfig = { duration: CLASP_MS, easing: Easing.out(Easing.cubic) };
    if (next) {
      tap();
      unlock.value = withTiming(1, claspConfig);
      flip.value = flip.value > 0.01 ? flipTiming : withDelay(CLASP_MS, flipTiming);
      return;
    }
    const latch = withTiming(0, claspConfig, (finished) => {
      if (finished) scheduleOnRN(tap);
    });
    flip.value = flipTiming;
    unlock.value = withDelay(FLIP_MS, latch);
  }

  if (!loaded) return null;

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.desk}>
        <StatusBar style="dark" />
        <View style={styles.stage} {...tilt.touch}>
          <Book width={width} height={height} open={open} flip={flip} unlock={unlock} tiltX={tilt.x} tiltY={tilt.y} pages={null} />
        </View>
        <Pressable accessibilityRole="button" onPress={toggle} style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
          <Text style={styles.buttonText}>{open ? 'Đóng thử' : 'Mở thử'}</Text>
        </Pressable>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  desk: {
    flex: 1,
    backgroundColor: colors.desk,
    experimental_backgroundImage: `radial-gradient(circle at 50% 40%, ${colors.desk} 45%, ${colors.deskEdge})`,
  },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  button: {
    alignSelf: 'center',
    minHeight: 48,
    minWidth: 160,
    marginBottom: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: colors.cognac,
    boxShadow: shadows.small,
  },
  pressed: { transform: [{ scale: 0.97 }] },
  buttonText: { fontFamily: fonts.medium, fontSize: 16, color: colors.onCognac },
});
