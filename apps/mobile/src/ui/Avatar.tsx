import { Text, View } from 'react-native';

import { initial } from '../lib/format';
import { fonts } from '../theme';
import { themed, useColors } from '../themed';

export function Avatar({ name, size = 48, tone = 'mint' }: { name: string; size?: number; tone?: 'mint' | 'page' | 'card' }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.circle, { width: size, height: size, borderRadius: size / 2, backgroundColor: colors[tone] }]}
    >
      <Text allowFontScaling={false} style={[styles.letter, { fontSize: size * 0.38, color: tone === 'mint' ? colors.onMint : colors.ink }]}>
        {initial(name)}
      </Text>
    </View>
  );
}

const useStyles = themed((colors) => ({
  circle: { alignItems: 'center', justifyContent: 'center' },
  letter: { fontFamily: fonts.medium },
}));
