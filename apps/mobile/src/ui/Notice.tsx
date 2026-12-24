import { Text, View } from 'react-native';

import { fonts, radius } from '../theme';
import { themed, useColors } from '../themed';
import { Icon } from './Icon';

export function Notice({ text }: { text: string }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View accessible accessibilityLiveRegion="polite" style={styles.box}>
      <Icon name="check" color={colors.onMint} />
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

const useStyles = themed((colors) => ({
  box: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 14, borderRadius: radius.card, backgroundColor: colors.mint },
  text: { flex: 1, fontFamily: fonts.medium, fontSize: 16, lineHeight: 24, color: colors.onMint },
}));
