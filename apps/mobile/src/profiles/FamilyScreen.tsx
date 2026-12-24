import { useNavigation } from '@react-navigation/native';
import { type Appointment, GENDER_LABELS, type ProfileSummary, RELATIONSHIP_LABELS, todayInVietnam } from '@smart-clinic/shared';
import { Linking, View } from 'react-native';

import { ageLabel, formatDate, formatTime, relativeDay } from '../lib/format';
import { webUrl } from '../lib/supabase';
import type { AppNavigation } from '../nav/Tabs';
import { space } from '../theme';
import { themed, useColors } from '../themed';
import { Avatar } from '../ui/Avatar';
import { Screen, Section } from '../ui/Card';
import { LoadError } from '../ui/EmptyState';
import { Icon } from '../ui/Icon';
import { insetAfter, List, ListRow } from '../ui/List';
import { SkeletonList } from '../ui/Skeleton';
import { nextVisit } from '../visits/visits';
import { useProfiles, useReloadOnFocus } from './ProfilesProvider';

export function FamilyScreen() {
  const colors = useColors();
  const styles = useStyles();
  const { profiles, visits, failed, reload, select, toneOf } = useProfiles();
  const { navigate } = useNavigation<AppNavigation>();
  useReloadOnFocus();

  const self = profiles?.find(({ isOwner, relationship }) => isOwner && relationship === 'self');
  const relatives = profiles?.filter((profile) => profile.isOwner && profile !== self) ?? [];
  const shared = profiles?.filter(({ isOwner }) => !isOwner) ?? [];

  function openHealth(profile: ProfileSummary) {
    select(profile.id);
    navigate('Health');
  }

  return (
    <Screen title="Gia đình" caption={profiles ? `${profiles.length} hồ sơ sức khỏe` : undefined}>
      {failed ? <LoadError message="Không tải được hồ sơ mới nhất." onRetry={reload} /> : null}
      {!profiles && !failed ? <SkeletonList label="Đang tải hồ sơ" avatar /> : null}
      {self ? (
        <List>
          <ListRow
            large
            title={self.fullName}
            detail={`Tôi · ${GENDER_LABELS[self.gender]} · ${ageLabel(self.dateOfBirth, todayInVietnam())}`}
            leading={<Avatar name={self.fullName} size={56} tone={toneOf(self.id)} />}
            trailing={<Icon name="next" color={colors.muted} />}
            accessibilityHint="Mở hồ sơ sức khỏe"
            onPress={() => openHealth(self)}
          />
        </List>
      ) : null}
      {profiles ? (
        <Section title="Người thân">
          <List inset={insetAfter(44)}>
            {relatives.map((profile) => (
              <Relative key={profile.id} profile={profile} visits={visits} onPress={() => openHealth(profile)} />
            ))}
            <ListRow
              accent
              title="Thêm người thân"
              detail="Mở trang web"
              leading={
                <View style={styles.add}>
                  <Icon name="plus" color={colors.onSoft} />
                </View>
              }
              trailing={<Icon name="open" color={colors.onSoft} />}
              accessibilityRole="link"
              onPress={() => Linking.openURL(`${webUrl}/patient/profiles/new`)}
            />
          </List>
        </Section>
      ) : null}
      {shared.length ? (
        <Section title="Được chia sẻ với tôi">
          <List inset={insetAfter(44)}>
            {shared.map((profile) => (
              <Relative key={profile.id} profile={profile} visits={visits} onPress={() => openHealth(profile)} />
            ))}
          </List>
        </Section>
      ) : null}
      <View style={styles.settings}>
        <List>
          <ListRow
            title="Cài đặt"
            leading={<Icon name="gear" color={colors.ink} size={22} />}
            trailing={<Icon name="next" color={colors.muted} />}
            onPress={() => navigate('Settings')}
          />
        </List>
      </View>
    </Screen>
  );
}

function Relative({ profile, visits, onPress }: { profile: ProfileSummary; visits: Appointment[] | null; onPress: () => void }) {
  const colors = useColors();
  const { toneOf } = useProfiles();
  const today = todayInVietnam();
  const next = nextVisit(visits?.filter(({ profileId }) => profileId === profile.id) ?? [], today);
  const age = ageLabel(profile.dateOfBirth, today);
  const about = `${profile.isOwner ? `${RELATIONSHIP_LABELS[profile.relationship]} · ` : ''}${GENDER_LABELS[profile.gender]} · ${age}`;
  const day = next ? relativeDay(next.appointmentDate, today) : '';
  const schedule = next ? `${day || formatDate(next.appointmentDate)}, ${formatTime(next.slotStartTime)}` : 'Chưa có lịch khám sắp tới';
  const upcoming = next && `Khám ${day.toLocaleLowerCase('vi') || `${next.appointmentDate.slice(8)}/${next.appointmentDate.slice(5, 7)}`} ${formatTime(next.slotStartTime)}`;

  return (
    <ListRow
      title={profile.fullName}
      detail={[profile.isOwner ? RELATIONSHIP_LABELS[profile.relationship] : 'Chỉ xem', age, upcoming].filter(Boolean).join(' · ')}
      leading={<Avatar name={profile.fullName} tone={toneOf(profile.id)} />}
      trailing={<Icon name="next" color={colors.muted} />}
      accessibilityLabel={[profile.fullName, about, !profile.isOwner && 'Chỉ xem', visits && schedule].filter(Boolean).join(', ')}
      accessibilityHint="Mở hồ sơ sức khỏe"
      onPress={onPress}
    />
  );
}

const useStyles = themed((colors) => ({
  add: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.soft },
  settings: { marginTop: space.edge },
}));
