import { BeVietnamPro_400Regular, BeVietnamPro_500Medium, BeVietnamPro_600SemiBold } from '@expo-google-fonts/be-vietnam-pro';
import { Lora_600SemiBold } from '@expo-google-fonts/lora';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { Book } from './src/book/Book';
import { colors, fonts, shadows } from './src/theme';

const WIDTH_SHARE = 0.79;
const ASPECT = 0.72;
const RESERVED_HEIGHT = 240;

export default function App() {
  const [loaded] = useFonts({ BeVietnamPro_400Regular, BeVietnamPro_500Medium, BeVietnamPro_600SemiBold, Lora_600SemiBold });
  const [open, setOpen] = useState(false);
  const window = useWindowDimensions();
  const flip = useSharedValue(0);
  const unlock = useSharedValue(0);
  const width = Math.min(window.width * WIDTH_SHARE, (window.height - RESERVED_HEIGHT) * ASPECT);
  const height = width / ASPECT;

  function toggle() {
    const next = open ? 0 : 1;
    const flipSpring = withSpring(next, { duration: 900, dampingRatio: 1, overshootClamping: true });
    const claspSpring = withSpring(next, { duration: 320, dampingRatio: 1 });
    unlock.value = next ? claspSpring : withDelay(600, claspSpring);
    flip.value = next ? withDelay(220, flipSpring) : flipSpring;
    setOpen(!open);
  }

  if (!loaded) return null;

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.desk}>
        <StatusBar style="dark" />
        <View style={styles.stage}>
          <Book width={width} height={height} flip={flip} unlock={unlock} pages={null} />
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
