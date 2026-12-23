import { StyleSheet, Text, View } from 'react-native';

import { initial } from '../lib/format';
import { colors, fonts } from '../theme';

export function Avatar({ name, size = 48, tone = 'mint' }: { name: string; size?: number; tone?: 'mint' | 'page' | 'card' }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.circle, { width: size, height: size, borderRadius: size / 2, backgroundColor: colors[tone] }]}
    >
      <Text allowFontScaling={false} style={[styles.letter, { fontSize: size * 0.38 }]}>
        {initial(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center' },
  letter: { fontFamily: fonts.medium, color: colors.ink },
});
