import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '../theme';
import { TagButton } from '../ui/TagButton';

type TagChoicesProps = {
  notice: string;
  onChoose: (mode: 'login' | 'register') => void;
};

export function TagChoices({ notice, onChoose }: TagChoicesProps) {
  return (
    <>
      {notice ? (
        <Text accessibilityLiveRegion="polite" style={styles.notice}>
          {notice}
        </Text>
      ) : null}
      <View style={styles.row}>
        <TagButton label="Đăng nhập" onPress={() => onChoose('login')} />
        <TagButton label="Đăng ký" quiet onPress={() => onChoose('register')} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  notice: { fontFamily: fonts.medium, fontSize: 16, color: colors.onCognacError, textAlign: 'center' },
});
