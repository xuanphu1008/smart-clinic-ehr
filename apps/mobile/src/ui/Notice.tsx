import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radius } from '../theme';
import { Icon } from './Icon';

export function Notice({ text }: { text: string }) {
  return (
    <View accessible accessibilityLiveRegion="polite" style={styles.box}>
      <Icon name="check" color={colors.ink} />
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 14, borderRadius: radius.card, backgroundColor: colors.mint },
  text: { flex: 1, fontFamily: fonts.medium, fontSize: 16, lineHeight: 24, color: colors.ink },
});
