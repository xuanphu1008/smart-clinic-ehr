import { useState } from 'react';
import { Alert, Linking, View } from 'react-native';

import app from '../../app.json';
import { supabase, webUrl } from '../lib/supabase';
import { useLoad } from '../lib/useLoad';
import { useProfiles } from '../profiles/ProfilesProvider';
import { space } from '../theme';
import { useColors } from '../themed';
import { BackButton, SecondaryButton } from '../ui/buttons';
import { Screen, Section } from '../ui/Card';
import { Icon } from '../ui/Icon';
import { List, ListRow } from '../ui/List';
import { Segments } from '../ui/Segments';
import { APPEARANCES, saveAppearance, savedAppearance } from './appearance';

const loadEmail = async () => (await supabase.auth.getSession()).data.session?.user.email;

export function SettingsScreen() {
  const colors = useColors();
  const { user } = useProfiles();
  const { data: email } = useLoad(loadEmail);
  const [appearance, setAppearance] = useState(savedAppearance);
  const [leaving, setLeaving] = useState(false);

  async function signOut() {
    setLeaving(true);
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) {
      console.warn(error);
      Alert.alert('Chưa đăng xuất được', 'Vui lòng kiểm tra kết nối mạng rồi thử lại.');
    }
    setLeaving(false);
  }

  return (
    <Screen top={<BackButton />} title="Cài đặt">
      <Section title="Tài khoản">
        <List>
          <ListRow title={user.fullName} detail={email ?? undefined} leading={<Icon name="user" color={colors.ink} size={22} />} />
        </List>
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
      <Section title="Quyền riêng tư">
        <List>
          <ListRow
            title="Chính sách dữ liệu"
            detail="Mở trên trang web"
            leading={<Icon name="note" color={colors.ink} size={22} />}
            trailing={<Icon name="open" color={colors.muted} />}
            accessibilityRole="link"
            onPress={() => Linking.openURL(`${webUrl}/privacy`)}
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
    </Screen>
  );
}
