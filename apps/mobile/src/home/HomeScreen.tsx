import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { type Appointment, DAY_OF_WEEK_LABELS, type ProfileSummary, todayInVietnam } from '@smart-clinic/shared';
import { ActivityIndicator, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';

import { formatTime, givenName, relativeDay, weekdayOf } from '../lib/format';
import { webUrl } from '../lib/supabase';
import type { TabParams } from '../nav/Tabs';
import { useProfiles } from '../profiles/ProfilesProvider';
import { colors, fonts, radius, space } from '../theme';
import { Avatar } from '../ui/Avatar';
import { PrimaryButton } from '../ui/buttons';
import { Card, CornerArrow, Screen, Section } from '../ui/Card';
import { LoadError } from '../ui/EmptyState';
import { PressScale } from '../ui/PressScale';
import { StatusPill } from '../ui/StatusPill';
import { nextVisit } from '../visits/visits';

const dayOf = (visit: Appointment) => visit.appointmentDate.slice(8);
const monthOf = (visit: Appointment) => `Tháng ${Number(visit.appointmentDate.slice(5, 7))}`;
const weekdayName = (date: string) => DAY_OF_WEEK_LABELS[weekdayOf(date)];

export function HomeScreen() {
  const { user, profiles, visits, failed, reload, select } = useProfiles();
  const { navigate } = useNavigation<BottomTabNavigationProp<TabParams>>();
  useFocusEffect(reload);

  const today = todayInVietnam();
  const next = visits && nextVisit(visits, today);
  const patient = profiles?.find(({ id }) => id === next?.profileId);

  function openVisits(profileId: string) {
    select(profileId);
    navigate('Visits');
  }

  return (
    <Screen
      title={`Chào,\n${givenName(user.fullName)}!`}
      top={
        <View style={styles.top}>
          <Avatar name={user.fullName} size={56} />
          <Text style={styles.today}>
            {weekdayName(today)}, {today.slice(8)}/{today.slice(5, 7)}
          </Text>
        </View>
      }
    >
      {failed ? <LoadError message="Không tải được lịch khám mới nhất." onRetry={reload} /> : null}
      {next ? (
        <NextVisit visit={next} patient={patient?.fullName ?? ''} today={today} onPress={() => openVisits(next.profileId)} />
      ) : visits ? (
        <Card dark style={styles.empty}>
          <Text maxFontSizeMultiplier={1.3} style={styles.emptyTitle}>
            Chưa có{'\n'}lịch khám{'\n'}
            <Text style={styles.accent}>sắp tới.</Text>
          </Text>
          <Text style={styles.onDark}>Đặt lịch cho bạn hoặc người thân, lịch sẽ hiện ở đây.</Text>
        </Card>
      ) : failed ? null : (
        <ActivityIndicator accessibilityLabel="Đang tải lịch khám" color={colors.ink} style={styles.loading} />
      )}
      <PrimaryButton icon="plus" label="Đặt lịch trên trang web" onPress={() => Linking.openURL(`${webUrl}/patient/appointments/new`)} />
      {visits && profiles && profiles.length > 1 ? (
        <Section title="Cả nhà">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.row}>
            {profiles.map((profile) => (
              <PersonTile
                key={profile.id}
                profile={profile}
                visit={nextVisit(
                  visits.filter(({ profileId }) => profileId === profile.id),
                  today,
                )}
                onPress={() => openVisits(profile.id)}
              />
            ))}
          </ScrollView>
        </Section>
      ) : null}
    </Screen>
  );
}

function NextVisit({ visit, patient, today, onPress }: { visit: Appointment; patient: string; today: string; onPress: () => void }) {
  const doctor = visit.doctorFullName ?? 'Chưa có tên bác sĩ';

  return (
    <PressScale accessibilityHint="Mở lịch khám của người này" onPress={onPress} style={styles.hero}>
      <View style={styles.status}>
        <StatusPill status={visit.status} />
        <Text style={styles.detail}>{relativeDay(visit.appointmentDate, today)}</Text>
      </View>
      <View style={styles.when}>
        <Text maxFontSizeMultiplier={1.1} style={styles.day}>
          {dayOf(visit)}
        </Text>
        <View style={styles.date}>
          <Text maxFontSizeMultiplier={1.2} style={styles.month}>
            {monthOf(visit)}
          </Text>
          <Text maxFontSizeMultiplier={1.3} style={styles.time}>
            {formatTime(visit.slotStartTime)} · {weekdayName(visit.appointmentDate)}
          </Text>
        </View>
      </View>
      <PersonRow name={patient} detail="Người khám" />
      <PersonRow name={doctor} detail={visit.specialtyName ?? 'Bác sĩ'} tone="card" />
      <CornerArrow />
    </PressScale>
  );
}

function PersonRow({ name, detail, tone }: { name: string; detail: string; tone?: 'card' }) {
  return (
    <View style={styles.person}>
      <Avatar name={name} size={48} tone={tone} />
      <View style={styles.personText}>
        <Text style={styles.detail}>{detail}</Text>
        <Text style={styles.name}>{name}</Text>
      </View>
    </View>
  );
}

function PersonTile({ profile, visit, onPress }: { profile: ProfileSummary; visit?: Appointment; onPress: () => void }) {
  return (
    <PressScale
      accessibilityLabel={`${profile.fullName}, ${visit ? `khám ngày ${dayOf(visit)} ${monthOf(visit)}, ${formatTime(visit.slotStartTime)}` : 'chưa có lịch'}`}
      onPress={onPress}
      style={[styles.tile, visit && styles.booked]}
    >
      {visit ? (
        <View style={styles.tileWhen}>
          <Text maxFontSizeMultiplier={1.1} style={styles.tileDay}>
            {dayOf(visit)}
          </Text>
          <Text maxFontSizeMultiplier={1.2} style={styles.tileDate}>
            {monthOf(visit)}
            {'\n'}
            {formatTime(visit.slotStartTime)}
          </Text>
        </View>
      ) : (
        <Avatar name={profile.fullName} size={52} tone="page" />
      )}
      <View>
        <Text numberOfLines={1} style={[styles.tileName, visit && styles.onBooked]}>
          {givenName(profile.fullName)}
        </Text>
        <Text style={[styles.detail, visit && styles.onDark]}>{visit ? 'Sắp khám' : 'Chưa có lịch'}</Text>
      </View>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 8 },
  today: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 24, color: colors.muted },
  loading: { height: 240 },
  empty: { minHeight: 280, justifyContent: 'space-between' },
  emptyTitle: { fontFamily: fonts.light, fontSize: 42, lineHeight: 54, letterSpacing: -1.5, color: colors.onDeep },
  accent: { color: colors.mint },
  onDark: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.onDeepMuted },
  hero: { gap: 8, padding: 12, paddingTop: 20, borderRadius: 36, backgroundColor: colors.card },
  status: { minHeight: 32, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, paddingLeft: 8, paddingRight: 64 },
  when: { flexDirection: 'row', alignItems: 'flex-end', gap: 14, paddingHorizontal: 8, paddingBottom: 8 },
  day: { marginLeft: -4, fontFamily: fonts.light, fontSize: 116, lineHeight: 128, letterSpacing: -7, color: colors.ink },
  date: { flex: 1, paddingBottom: 20 },
  month: { fontFamily: fonts.body, fontSize: 28, lineHeight: 36, letterSpacing: -1, color: colors.ink },
  time: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 24, color: colors.ink },
  person: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8, paddingRight: 20, borderRadius: 32, backgroundColor: colors.page },
  personText: { flex: 1 },
  detail: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.muted },
  name: { fontFamily: fonts.medium, fontSize: 17, lineHeight: 25, color: colors.ink },
  bleed: { marginHorizontal: -space.edge },
  row: { gap: space.gap, paddingHorizontal: space.edge },
  tile: { width: 176, minHeight: 168, justifyContent: 'space-between', gap: 16, padding: 18, borderRadius: radius.card, backgroundColor: colors.card },
  booked: { backgroundColor: colors.deep },
  tileWhen: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tileDay: { fontFamily: fonts.light, fontSize: 52, lineHeight: 62, letterSpacing: -3, color: colors.mint },
  tileDate: { flex: 1, fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, color: colors.onDeep },
  tileName: { fontFamily: fonts.medium, fontSize: 20, lineHeight: 28, letterSpacing: -0.4, color: colors.ink },
  onBooked: { color: colors.onDeep },
});
