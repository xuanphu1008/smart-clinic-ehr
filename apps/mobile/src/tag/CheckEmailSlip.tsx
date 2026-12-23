import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '../theme';
import { PrimaryButton } from '../ui/buttons';
import { InkStamp } from '../ui/InkStamp';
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
        <InkStamp text="Kiểm tra email" />
        <Text style={styles.text}>Kiểm tra hộp thư để xác nhận email và đặt mật khẩu, rồi quay lại đăng nhập.</Text>
      </View>
    </SheetLayout>
  );
}

const styles = StyleSheet.create({
  body: { gap: 18, paddingVertical: 12 },
  text: { fontFamily: fonts.body, fontSize: 16, color: colors.ink, textAlign: 'center' },
});
