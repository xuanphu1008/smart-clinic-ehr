import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { AccessibilityInfo, Linking, Platform, Text, View } from 'react-native';

import app from '../../app.json';
import { supabase, webUrl } from '../lib/supabase';
import { useLoad } from '../lib/useLoad';
import type { AppNavigation } from '../nav/Tabs';
import { useProfiles } from '../profiles/ProfilesProvider';
import { space, text } from '../theme';
import { themed, useColors } from '../themed';
import { BackButton, SecondaryButton } from '../ui/buttons';
import { Screen, Section } from '../ui/Card';
import { type ConfirmProps, ConfirmSheet } from '../ui/ConfirmSheet';
import { Icon } from '../ui/Icon';
import { insetAfter, List, ListRow } from '../ui/List';
import { Notice } from '../ui/Notice';
import { Segments } from '../ui/Segments';
import { SwitchRow } from '../ui/SwitchRow';
import { sendPasswordReset, signOutHere, signOutOthers } from './account';
import { APPEARANCES, saveAppearance, savedAppearance } from './appearance';
import { useLock } from './LockProvider';
import type { LockAfter } from './preferences';
import { usePreferences } from './PreferencesProvider';
import { BlockedNotice, useReminderPermission } from './reminderPermission';

const loadEmail = async () => (await supabase.auth.getSession()).data.session?.user.email;

const LOCK_DELAYS = [
  { value: '0', label: 'Ngay' },
  { value: '60', label: '1 phút' },
  { value: '300', label: '5 phút' },
];

const NO_SCREEN_LOCK = 'Máy chưa đặt khóa màn hình. Vui lòng đặt mã khóa, vân tay hoặc khuôn mặt trong cài đặt của máy rồi thử lại.';

export function SettingsScreen() {
  const colors = useColors();
  const styles = useStyles();
  const { preferences, update } = usePreferences();
  const { authenticate } = useLock();
  const [lockNotice, setLockNotice] = useState('');
  const { navigate } = useNavigation<AppNavigation>();
  const { user } = useProfiles();
  const { data: email } = useLoad(loadEmail);
  const [appearance, setAppearance] = useState(savedAppearance);
  const [leaving, setLeaving] = useState(false);
  const [confirm, setConfirm] = useState<Omit<ConfirmProps, 'cancel' | 'onClose'> | null>(null);
  const [notice, setNotice] = useState('');
  const permission = useReminderPermission();
  const reminding = preferences.remindDay || preferences.remindHours;

  async function toggleReminder(key: 'remindDay' | 'remindHours', on: boolean) {
    if (!on) permission.forget();
    else if (!(await permission.ask())) return;
    update({ [key]: on });
  }

  function ask(next: NonNullable<typeof confirm>) {
    setNotice('');
    setConfirm(next);
  }

  async function done(sending: Promise<string | undefined>, success: string) {
    const error = await sending;
    if (!error) setNotice(success);
    return error;
  }

  async function signOut() {
    setLeaving(true);
    await signOutHere();
    setLeaving(false);
  }

  async function toggleLock(on: boolean) {
    setLockNotice('');
    const result = await authenticate(on ? 'Bật khóa ứng dụng' : 'Tắt khóa ứng dụng');
    if (result === true || (!on && result === 'unavailable')) update({ lock: on });
    else if (result === 'unavailable') {
      setLockNotice(NO_SCREEN_LOCK);
      AccessibilityInfo.announceForAccessibility(NO_SCREEN_LOCK);
    }
  }

  return (
    <Screen top={<BackButton />} title="Cài đặt">
      <Section title="Tài khoản">
        <List inset={insetAfter(22)}>
          <ListRow title={user.fullName} detail={email ?? undefined} leading={<Icon name="user" color={colors.ink} size={22} />} />
          {email ? (
            <ListRow
              title="Đổi mật khẩu"
              detail="Nhận liên kết qua email"
              leading={<Icon name="lock" color={colors.ink} size={22} />}
              trailing={<Icon name="next" color={colors.muted} />}
              onPress={() =>
                ask({
                  title: 'Đổi mật khẩu?',
                  detail: `Chúng tôi gửi liên kết đặt mật khẩu mới tới ${email}. Đổi xong, bạn cần đăng nhập lại trên mọi thiết bị, kể cả máy này.`,
                  action: 'Gửi liên kết',
                  busy: 'Đang gửi…',
                  run: () => done(sendPasswordReset(email), `Đã gửi liên kết tới ${email}. Liên kết có hiệu lực trong 1 giờ.`),
                })
              }
            />
          ) : null}
          <ListRow
            title="Đăng xuất khỏi thiết bị khác"
            detail="Máy này vẫn đăng nhập"
            leading={<Icon name="phone" color={colors.ink} size={22} />}
            trailing={<Icon name="next" color={colors.muted} />}
            onPress={() =>
              ask({
                title: 'Đăng xuất khỏi thiết bị khác?',
                detail: 'Điện thoại và trình duyệt khác đang dùng tài khoản này sẽ phải đăng nhập lại, chậm nhất sau 1 giờ.',
                action: 'Đăng xuất thiết bị khác',
                busy: 'Đang đăng xuất…',
                run: () => done(signOutOthers(), 'Đã đăng xuất khỏi các thiết bị khác.'),
              })
            }
          />
        </List>
        {notice ? <Notice key={notice} text={notice} /> : null}
      </Section>
      <Section title="Giao diện">
        <Segments
          options={[...APPEARANCES]}
          value={appearance}
          surface="card"
          onChange={(choice) => {
            setAppearance(choice);
            saveAppearance(choice);
          }}
        />
      </Section>
      <Section title="Nhắc lịch khám">
        {permission.refused || (reminding && !permission.allowed) ? <BlockedNotice /> : null}
        <List inset={insetAfter(22)}>
          <SwitchRow title="Trước 1 ngày" icon="bell" value={preferences.remindDay} onChange={(on) => toggleReminder('remindDay', on)} />
          <SwitchRow title="Trước 2 giờ" icon="clock" value={preferences.remindHours} onChange={(on) => toggleReminder('remindHours', on)} />
        </List>
      </Section>
      <Section title="Bảo mật">
        {lockNotice ? <Notice danger text={lockNotice} /> : null}
        <List inset={insetAfter(22)}>
          <SwitchRow title="Khóa ứng dụng" detail="Mở bằng vân tay, khuôn mặt hoặc mã khóa máy" icon="lock" value={preferences.lock} onChange={toggleLock} />
          <SwitchRow
            title="Ẩn nội dung khi chuyển ứng dụng"
            detail={Platform.OS === 'ios' ? 'Che màn hình trong danh sách ứng dụng' : 'Cũng chặn chụp màn hình'}
            icon="eyeOff"
            value={preferences.hide}
            onChange={(hide) => update({ hide })}
          />
        </List>
        {preferences.lock ? (
          <>
            <Text style={styles.label}>Khóa lại sau khi rời ứng dụng</Text>
            <Segments options={LOCK_DELAYS} value={String(preferences.lockAfter)} surface="card" onChange={(delay) => update({ lockAfter: Number(delay) as LockAfter })} />
          </>
        ) : null}
      </Section>
      <Section title="Quyền riêng tư">
        <List inset={insetAfter(22)}>
          <ListRow
            title="Ai xem được hồ sơ"
            detail="Người thân và liên kết chia sẻ"
            leading={<Icon name="family" color={colors.ink} size={22} />}
            trailing={<Icon name="next" color={colors.muted} />}
            onPress={() => navigate('Access')}
          />
          <ListRow
            title="Chính sách dữ liệu"
            detail="Mở trên trang web"
            leading={<Icon name="note" color={colors.ink} size={22} />}
            trailing={<Icon name="open" color={colors.muted} />}
            accessibilityRole="link"
            onPress={() => Linking.openURL(`${webUrl}/privacy`)}
          />
          <ListRow
            title="Xóa tài khoản"
            detail="Gửi yêu cầu tới phòng khám"
            leading={<Icon name="user" color={colors.ink} size={22} />}
            trailing={<Icon name="next" color={colors.muted} />}
            onPress={() => navigate('Deletion')}
          />
        </List>
      </Section>
      <Section title="Giới thiệu">
        <List>
          <ListRow title={app.expo.name} detail={`Phiên bản ${app.expo.version}`} leading={<Icon name="info" color={colors.ink} size={22} />} />
        </List>
      </Section>
      <View style={{ marginTop: space.md }}>
        <SecondaryButton label={leaving ? 'Đang đăng xuất…' : 'Đăng xuất'} disabled={leaving} onPress={signOut} />
      </View>
      {confirm ? <ConfirmSheet {...confirm} cancel="Để sau" onClose={() => setConfirm(null)} /> : null}
    </Screen>
  );
}

const useStyles = themed((colors) => ({
  label: { ...text.caption, color: colors.muted },
}));
