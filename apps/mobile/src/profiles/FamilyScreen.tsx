import { useFocusEffect } from '@react-navigation/native';
import { GENDER_LABELS, type ProfileSummary, RELATIONSHIP_LABELS } from '@smart-clinic/shared';
import { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';

import { formatDate } from '../lib/format';
import { supabase } from '../lib/supabase';
import { colors, fonts, radius } from '../theme';
import { Avatar } from '../ui/Avatar';
import { SecondaryButton } from '../ui/buttons';
import { Card, Screen, Section } from '../ui/Card';
import { EmptyState, LoadError } from '../ui/EmptyState';
import { useProfiles } from './ProfilesProvider';

export function FamilyScreen() {
  const { user, profiles, failed, reload } = useProfiles();
  const [leaving, setLeaving] = useState(false);
  useFocusEffect(reload);

  const own = profiles?.filter(({ isOwner }) => isOwner) ?? [];
  const shared = profiles?.filter(({ isOwner }) => !isOwner) ?? [];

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
    <Screen title="Gia đình">
      {failed ? <LoadError message="Không tải được danh sách hồ sơ mới nhất." onRetry={reload} /> : null}
      {!profiles && !failed ? <ActivityIndicator accessibilityLabel="Đang tải hồ sơ" color={colors.ink} /> : null}
      {profiles ? (
        <Section title="Hồ sơ của tôi">
          {own.length ? own.map((profile) => <ProfileCard key={profile.id} profile={profile} />) : <EmptyState title="Chưa có hồ sơ nào" />}
        </Section>
      ) : null}
      {shared.length ? (
        <Section title="Được chia sẻ với tôi">
          {shared.map((profile) => (
            <ProfileCard key={profile.id} profile={profile} />
          ))}
        </Section>
      ) : null}
      <Section title="Tài khoản">
        <Text style={styles.detail}>Đang đăng nhập bằng tài khoản của {user.fullName}.</Text>
        <SecondaryButton label={leaving ? 'Đang đăng xuất…' : 'Đăng xuất'} disabled={leaving} onPress={signOut} />
      </Section>
    </Screen>
  );
}

function ProfileCard({ profile }: { profile: ProfileSummary }) {
  return (
    <View accessible>
      <Card style={styles.card}>
        <Avatar name={profile.fullName} />
        <View style={styles.info}>
          <Text style={styles.name}>{profile.fullName}</Text>
          <Text style={styles.detail}>
            {GENDER_LABELS[profile.gender]} · {formatDate(profile.dateOfBirth)}
          </Text>
          <Text style={styles.chip}>{profile.isOwner ? RELATIONSHIP_LABELS[profile.relationship] : 'Chỉ xem'}</Text>
        </View>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  info: { flex: 1, gap: 4 },
  name: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 25, color: colors.ink },
  detail: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.muted },
  chip: {
    alignSelf: 'flex-start',
    marginTop: 4,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.pill,
    overflow: 'hidden',
    backgroundColor: colors.page,
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.ink,
  },
});
