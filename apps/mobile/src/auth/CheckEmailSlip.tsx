import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '../theme';
import { PrimaryButton } from '../ui/buttons';
import { Icon } from '../ui/Icon';
import { SheetLayout } from './SheetLayout';

export function CheckEmailSlip({ onLogin, onClose }: { onLogin: () => void; onClose: () => void }) {
  return (
    <SheetLayout
      title="Đã gửi đăng ký"
      subtitle="Còn một bước nữa."
      onClose={onClose}
      footer={<PrimaryButton label="Đăng nhập" onPress={onLogin} />}
    >
      <View style={styles.body}>
        <View style={styles.badge}>
          <Icon name="mail" color={colors.ink} size={36} />
        </View>
        <Text accessibilityLiveRegion="polite" style={styles.text}>Kiểm tra hộp thư để xác nhận email và đặt mật khẩu, rồi quay lại đăng nhập.</Text>
      </View>
    </SheetLayout>
  );
}

const styles = StyleSheet.create({
  body: { alignItems: 'center', gap: 18, paddingVertical: 12 },
  badge: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.mint },
  text: { fontFamily: fonts.body, fontSize: 16, color: colors.ink, textAlign: 'center' },
});
