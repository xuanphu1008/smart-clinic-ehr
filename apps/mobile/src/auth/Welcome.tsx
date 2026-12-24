import { Text, View } from 'react-native';

import { fonts, radius, space } from '../theme';
import { themed, useColors } from '../themed';
import { PrimaryButton, SecondaryButton } from '../ui/buttons';
import { Rings } from '../ui/Card';
import { Icon } from '../ui/Icon';

export function Welcome({ notice, onChoose }: { notice: string; onChoose: (mode: 'login' | 'register') => void }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={styles.page}>
      <View style={styles.hero}>
        <Rings />
        <View style={styles.brand}>
          <View style={styles.mark}>
            <Icon name="plus" color={colors.onMint} size={24} />
          </View>
          <Text style={styles.name}>Smart Clinic</Text>
        </View>
        <View style={styles.copy}>
          <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.headline}>
            Sức khỏe{'\n'}cả nhà,{'\n'}
            <Text style={styles.accent}>một nơi.</Text>
          </Text>
          <Text style={styles.lead}>Lịch khám và hồ sơ sức khỏe của từng người thân.</Text>
        </View>
      </View>
      {notice ? (
        <Text accessibilityLiveRegion="polite" style={styles.notice}>
          {notice}
        </Text>
      ) : null}
      <PrimaryButton label="Đăng nhập" onPress={() => onChoose('login')} />
      <SecondaryButton label="Tạo tài khoản" onPress={() => onChoose('register')} />
    </View>
  );
}

const useStyles = themed((colors) => ({
  page: { flex: 1, gap: space.gap, padding: space.edge },
  hero: { flex: 1, justifyContent: 'space-between', overflow: 'hidden', padding: 24, borderRadius: radius.card, backgroundColor: colors.deep },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  mark: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.mint },
  name: { fontFamily: fonts.bold, fontSize: 20, color: colors.onDeep },
  copy: { gap: 16 },
  headline: { fontFamily: fonts.light, fontSize: 52, lineHeight: 66, letterSpacing: -1.5, color: colors.onDeep },
  accent: { color: colors.mint },
  lead: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.onDeepMuted },
  notice: {
    padding: 14,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: colors.dangerSoft,
    fontFamily: fonts.medium,
    fontSize: 16,
    color: colors.danger,
    textAlign: 'center',
  },
}));
