import { StyleSheet, Text, View } from 'react-native';

import { initial } from '../lib/format';
import { colors, fonts } from '../theme';

export function Avatar({ name }: { name: string }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.circle}>
      <Text maxFontSizeMultiplier={1.2} style={styles.letter}>
        {initial(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.mint },
  letter: { fontFamily: fonts.bold, fontSize: 18, color: colors.ink },
});
