import { Text, View } from 'react-native';

import { fonts, radius, text } from '../theme';
import { themed, useColors } from '../themed';
import { Icon } from './Icon';

export function Notice({ text }: { text: string }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View accessible accessibilityLiveRegion="polite" style={styles.box}>
      <Icon name="check" color={colors.onSoft} />
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

const useStyles = themed((colors) => ({
  box: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 14, borderRadius: radius.card, backgroundColor: colors.soft },
  text: { ...text.body, flex: 1, fontFamily: fonts.medium, color: colors.onSoft },
}));
