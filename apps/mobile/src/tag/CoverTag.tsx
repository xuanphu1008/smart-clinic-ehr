import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts, shadows } from '../theme';
import { PressScale } from '../ui/PressScale';
import { Rivet } from './Rivet';

export function CoverTag({ onChoose }: { onChoose: (mode: 'login' | 'register') => void }) {
  return (
    <View style={styles.tag}>
      <Rivet />
      <PressScale onPress={() => onChoose('login')} style={styles.primary}>
        <Text maxFontSizeMultiplier={1.3} style={styles.primaryText}>
          Đăng nhập
        </Text>
      </PressScale>
      <PressScale onPress={() => onChoose('register')} style={styles.secondary}>
        <Text maxFontSizeMultiplier={1.3} style={styles.secondaryText}>
          Đăng ký
        </Text>
      </PressScale>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
    padding: 6,
    paddingLeft: 10,
    borderRadius: 10,
    backgroundColor: colors.cognac,
    boxShadow: shadows.small,
  },
  primary: { minHeight: 44, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 6, backgroundColor: colors.paper },
  primaryText: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  secondary: { minHeight: 44, paddingHorizontal: 6, justifyContent: 'center' },
  secondaryText: { fontFamily: fonts.medium, fontSize: 16, color: colors.onCognac },
});
