import { StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { colors, fonts } from '../theme';

export function InkStamp({ text }: { text: string }) {
  return (
    <Animated.View entering={ZoomIn.duration(250)} style={styles.center}>
      <View style={styles.paper}>
        <View style={styles.ring}>
          <Text accessibilityLiveRegion="polite" style={styles.text}>
            {text}
          </Text>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  center: { alignSelf: 'center' },
  paper: { padding: 4, borderRadius: 10, backgroundColor: colors.paper, transform: [{ rotate: '-4deg' }] },
  ring: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 7, borderWidth: 2, borderColor: colors.spine },
  text: { fontFamily: fonts.bold, fontSize: 17, letterSpacing: 1, color: colors.spine, textTransform: 'uppercase' },
});
