import { BeVietnamPro_400Regular, BeVietnamPro_500Medium, BeVietnamPro_600SemiBold } from '@expo-google-fonts/be-vietnam-pro';
import { Mali_600SemiBold } from '@expo-google-fonts/mali';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { Book } from './src/book/Book';
import { colors, fonts, shadows } from './src/theme';

export default function App() {
  const [loaded] = useFonts({ BeVietnamPro_400Regular, BeVietnamPro_500Medium, BeVietnamPro_600SemiBold, Mali_600SemiBold });
  const [open, setOpen] = useState(false);
  const flip = useSharedValue(0);
  const unlock = useSharedValue(0);

  function toggle() {
    const next = open ? 0 : 1;
    unlock.value = withSpring(next, { duration: 250, dampingRatio: 0.8 });
    flip.value = withDelay(next ? 150 : 0, withSpring(next, { duration: 700, dampingRatio: 1 }));
    setOpen(!open);
  }

  if (!loaded) return null;

  const button = (
    <Pressable accessibilityRole="button" onPress={toggle} style={styles.button}>
      <Text style={styles.buttonText}>{open ? 'Đóng thử' : 'Mở thử'}</Text>
    </Pressable>
  );

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.desk}>
        <StatusBar style="dark" />
        <Book flip={flip} unlock={unlock} pages={<View style={styles.pages}>{button}</View>} cover={<View style={styles.pages}>{button}</View>} />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  desk: {
    flex: 1,
    paddingHorizontal: 26,
    paddingTop: 20,
    paddingBottom: 44,
    experimental_backgroundImage: `radial-gradient(circle at 50% 35%, ${colors.desk}, ${colors.deskEdge})`,
    backgroundColor: colors.desk,
  },
  pages: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  button: { minHeight: 52, paddingHorizontal: 28, justifyContent: 'center', borderRadius: 14, backgroundColor: colors.tag, boxShadow: shadows.raised },
  buttonText: { fontFamily: fonts.bold, fontSize: 18, color: colors.paper },
});
