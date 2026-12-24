import { Text, View } from 'react-native';

import { fonts, radius, space, text } from '../theme';
import { themed, useColors } from '../themed';
import { Icon } from './Icon';

export function Notice({ text, danger }: { text: string; danger?: boolean }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View accessible accessibilityLiveRegion={danger ? 'none' : 'polite'} style={[styles.box, danger && styles.dangerBox]}>
      <Icon name={danger ? 'info' : 'check'} color={danger ? colors.danger : colors.onSoft} />
      <Text style={[styles.text, danger && styles.dangerText]}>{text}</Text>
    </View>
  );
}

const useStyles = themed((colors) => ({
  box: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.edge, paddingVertical: space.md, borderRadius: radius.card, backgroundColor: colors.soft },
  text: { ...text.body, flex: 1, fontFamily: fonts.medium, color: colors.onSoft },
  dangerBox: { backgroundColor: colors.dangerSoft },
  dangerText: { color: colors.danger },
}));
