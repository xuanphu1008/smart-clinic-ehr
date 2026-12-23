import { StyleSheet, Text } from 'react-native';

import { colors, fonts } from '../theme';
import { InkStamp } from '../ui/InkStamp';
import { TagButton } from '../ui/TagButton';

export function CheckEmailSlip({ onLogin, onClose }: { onLogin: () => void; onClose: () => void }) {
  return (
    <>
      <InkStamp text="Kiểm tra email" />
      <Text style={styles.text}>Kiểm tra hộp thư để xác nhận email và đặt mật khẩu, rồi quay lại đăng nhập.</Text>
      <TagButton label="Đăng nhập" onPress={onLogin} />
      <TagButton label="Đóng" quiet onPress={onClose} />
    </>
  );
}

const styles = StyleSheet.create({
  text: { fontFamily: fonts.body, fontSize: 16, color: colors.onCognac, textAlign: 'center' },
});
