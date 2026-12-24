import { Text, View } from 'react-native';

import { fonts, motion, radius, space, text } from '../theme';
import { themed, useColors } from '../themed';
import { Icon } from './Icon';
import { Tick } from './Tick';

export function Notice({ text, danger }: { text: string; danger?: boolean }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View accessible accessibilityLiveRegion={danger ? 'none' : 'polite'} style={[styles.box, danger && styles.dangerBox]}>
      {danger ? <Icon name="info" color={colors.danger} /> : <Tick delay={motion.fade} />}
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
