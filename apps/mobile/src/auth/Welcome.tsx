import { Text, View } from 'react-native';

import { radius, space, text } from '../theme';
import { themed, useColors } from '../themed';
import { PrimaryButton, SecondaryButton } from '../ui/buttons';
import { Rings } from '../ui/Card';
import { Icon } from '../ui/Icon';
import { Notice } from '../ui/Notice';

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
          <Text maxFontSizeMultiplier={1.4} style={styles.name}>Smart Clinic</Text>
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
        <View accessibilityLiveRegion="polite">
          <Notice danger text={notice} />
        </View>
      ) : null}
      <PrimaryButton label="Đăng nhập" onPress={() => onChoose('login')} />
      <SecondaryButton label="Tạo tài khoản" onPress={() => onChoose('register')} />
    </View>
  );
}

const useStyles = themed((colors) => ({
  page: { flex: 1, gap: space.md, padding: space.edge },
  hero: { flex: 1, justifyContent: 'space-between', overflow: 'hidden', padding: space.xl, borderRadius: radius.hero, backgroundColor: colors.deep },
  brand: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  mark: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.mint },
  name: { ...text.heading, color: colors.onDeep },
  copy: { gap: space.lg },
  headline: { ...text.number, color: colors.onDeep },
  accent: { color: colors.mint },
  lead: { ...text.body, color: colors.onDeepMuted },
}));
