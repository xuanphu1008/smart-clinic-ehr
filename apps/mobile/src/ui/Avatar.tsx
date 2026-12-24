import { Text, View } from 'react-native';

import { initial } from '../lib/format';
import { type Tone, toneColors } from '../profiles/personTone';
import { fonts } from '../theme';
import { themed, useColors } from '../themed';

export function Avatar({ name, size = 44, tone = 'neutral', onCard }: { name: string; size?: number; tone?: Tone; onCard?: boolean }) {
  const colors = useColors();
  const styles = useStyles();
  const { backgroundColor, color } = toneColors(colors, tone);
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.circle, { width: size, height: size, borderRadius: size / 2, backgroundColor: onCard ? colors.card : backgroundColor }]}
    >
      <Text allowFontScaling={false} style={[styles.letter, { fontSize: Math.max(14, size * 0.36), color }]}>
        {initial(name)}
      </Text>
    </View>
  );
}

const useStyles = themed(() => ({
  circle: { alignItems: 'center', justifyContent: 'center' },
  letter: { fontFamily: fonts.bold },
}));
