import { useState } from 'react';
import { Alert, Linking } from 'react-native';

import app from '../../app.json';
import { supabase, webUrl } from '../lib/supabase';
import { useLoad } from '../lib/useLoad';
import { useProfiles } from '../profiles/ProfilesProvider';
import { BackButton, SecondaryButton } from '../ui/buttons';
import { Card, Screen, Section } from '../ui/Card';
import { Segments } from '../ui/Segments';
import { APPEARANCES, saveAppearance, savedAppearance } from './appearance';
import { LinkRow, Row } from './rows';

const loadEmail = async () => (await supabase.auth.getSession()).data.session?.user.email;

export function SettingsScreen() {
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
        <Card>
          <Row icon="user" label={user.fullName} detail={email ?? undefined} />
        </Card>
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
        <Card>
          <LinkRow external icon="note" label="Chính sách dữ liệu" detail="Mở trên trang web" onPress={() => Linking.openURL(`${webUrl}/privacy`)} />
        </Card>
      </Section>
      <Section title="Giới thiệu">
        <Card>
          <Row icon="info" label={app.expo.name} detail={`Phiên bản ${app.expo.version}`} />
        </Card>
      </Section>
      <SecondaryButton label={leaving ? 'Đang đăng xuất…' : 'Đăng xuất'} disabled={leaving} onPress={signOut} />
    </Screen>
  );
}
