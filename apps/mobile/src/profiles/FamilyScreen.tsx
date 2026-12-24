import { useNavigation } from '@react-navigation/native';
import { type Appointment, GENDER_LABELS, type ProfileSummary, RELATIONSHIP_LABELS, todayInVietnam } from '@smart-clinic/shared';
import { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';

import { ageLabel, formatDate, formatTime, relativeDay } from '../lib/format';
import { supabase } from '../lib/supabase';
import type { AppNavigation } from '../nav/Tabs';
import { colors, fonts, radius } from '../theme';
import { Avatar } from '../ui/Avatar';
import { SecondaryButton, WebLink } from '../ui/buttons';
import { CornerArrow, Screen, Section } from '../ui/Card';
import { LoadError } from '../ui/EmptyState';
import { Icon } from '../ui/Icon';
import { PressScale } from '../ui/PressScale';
import { nextVisit } from '../visits/visits';
import { useProfiles, useReloadOnFocus } from './ProfilesProvider';

export function FamilyScreen() {
  const { user, profiles, visits, failed, reload, select } = useProfiles();
  const { navigate } = useNavigation<AppNavigation>();
  const [leaving, setLeaving] = useState(false);
  useReloadOnFocus();

  const self = profiles?.find(({ isOwner, relationship }) => isOwner && relationship === 'self');
  const relatives = profiles?.filter((profile) => profile.isOwner && profile !== self) ?? [];
  const shared = profiles?.filter(({ isOwner }) => !isOwner) ?? [];

  function openHealth(profile: ProfileSummary) {
    select(profile.id);
    navigate('Health');
  }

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
    <Screen title="Gia đình" caption={profiles ? `${profiles.length} hồ sơ sức khỏe` : undefined}>
      {failed ? <LoadError message="Không tải được hồ sơ mới nhất." onRetry={reload} /> : null}
      {!profiles && !failed ? <ActivityIndicator accessibilityLabel="Đang tải hồ sơ" color={colors.ink} /> : null}
      {self ? (
        <View accessible style={styles.self}>
          <Avatar name={self.fullName} size={104} />
          <View style={styles.info}>
            <Text maxFontSizeMultiplier={1.3} style={styles.selfName}>
              {self.fullName}
            </Text>
            <Text style={styles.detail}>
              {GENDER_LABELS[self.gender]} · {ageLabel(self.dateOfBirth, todayInVietnam())}
            </Text>
            <Text style={styles.detail}>Sinh ngày {formatDate(self.dateOfBirth)}</Text>
          </View>
        </View>
      ) : null}
      {profiles ? (
        <Section title="Người thân">
          {relatives.map((profile) => (
            <Relative key={profile.id} profile={profile} visits={visits} onPress={() => openHealth(profile)} />
          ))}
          <WebLink label="Thêm người thân trên trang web" path="/patient/profiles/new" />
        </Section>
      ) : null}
      {shared.length ? (
        <Section title="Được chia sẻ với tôi">
          {shared.map((profile) => (
            <Relative key={profile.id} profile={profile} visits={visits} onPress={() => openHealth(profile)} />
          ))}
        </Section>
      ) : null}
      <Section title="Tài khoản">
        <Text style={styles.detail}>Đang đăng nhập: {user.fullName}</Text>
        <SecondaryButton label={leaving ? 'Đang đăng xuất…' : 'Đăng xuất'} disabled={leaving} onPress={signOut} />
      </Section>
    </Screen>
  );
}

function Relative({ profile, visits, onPress }: { profile: ProfileSummary; visits: Appointment[] | null; onPress: () => void }) {
  const today = todayInVietnam();
  const next = nextVisit(visits?.filter(({ profileId }) => profileId === profile.id) ?? [], today);
  const about = `${profile.isOwner ? `${RELATIONSHIP_LABELS[profile.relationship]} · ` : ''}${GENDER_LABELS[profile.gender]} · ${ageLabel(profile.dateOfBirth, today)}`;
  const schedule = next
    ? `${relativeDay(next.appointmentDate, today) || formatDate(next.appointmentDate)}, ${formatTime(next.slotStartTime)}`
    : 'Chưa có lịch khám sắp tới';

  return (
    <PressScale
      accessibilityLabel={[profile.fullName, about, !profile.isOwner && 'Chỉ xem', visits && schedule].filter(Boolean).join(', ')}
      accessibilityHint="Mở hồ sơ sức khỏe"
      onPress={onPress}
      style={styles.card}
    >
      <View style={styles.person}>
        <Avatar name={profile.fullName} size={56} tone={profile.isOwner ? 'mint' : 'page'} />
        <View style={styles.info}>
          <Text style={styles.name}>{profile.fullName}</Text>
          <Text style={styles.detail}>{about}</Text>
          {profile.isOwner ? null : <Text style={styles.chip}>Chỉ xem</Text>}
        </View>
      </View>
      {visits ? (
        <View style={styles.visit}>
          <Icon name="calendar" color={next ? colors.ink : colors.muted} />
          <Text style={[styles.visitText, !next && styles.quiet]}>{schedule}</Text>
        </View>
      ) : null}
      <CornerArrow />
    </PressScale>
  );
}

const styles = StyleSheet.create({
  self: { flexDirection: 'row', alignItems: 'center', gap: 20, marginTop: 4 },
  selfName: { fontFamily: fonts.body, fontSize: 30, lineHeight: 39, letterSpacing: -1, color: colors.ink },
  info: { flex: 1 },
  card: { gap: 12, padding: 12, borderRadius: 36, backgroundColor: colors.card },
  person: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingRight: 52 },
  name: { fontFamily: fonts.medium, fontSize: 19, lineHeight: 27, letterSpacing: -0.3, color: colors.ink },
  detail: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.muted },
  chip: { alignSelf: 'flex-start', marginTop: 4, paddingHorizontal: 14, paddingVertical: 6, borderRadius: radius.pill, overflow: 'hidden', backgroundColor: colors.page, fontFamily: fonts.medium, fontSize: 14, color: colors.ink },
  visit: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, borderRadius: 26, backgroundColor: colors.page },
  visitText: { flex: 1, fontFamily: fonts.medium, fontSize: 16, lineHeight: 24, color: colors.ink },
  quiet: { fontFamily: fonts.body, color: colors.muted },
});
