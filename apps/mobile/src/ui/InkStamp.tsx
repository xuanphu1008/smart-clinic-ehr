import { StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { colors, fonts } from '../theme';

export function InkStamp({ text }: { text: string }) {
  return (
    <Animated.View entering={ZoomIn.duration(220)} style={styles.center}>
      <View style={styles.ring}>
        <Text accessibilityLiveRegion="polite" style={styles.text}>
          {text}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  center: { alignSelf: 'center' },
  ring: {
    transform: [{ rotate: '-4deg' }],
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.cover,
  },
  text: { fontFamily: fonts.bold, fontSize: 17, letterSpacing: 1.5, color: colors.cover, textTransform: 'uppercase' },
});
