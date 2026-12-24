import { useNavigation } from '@react-navigation/native';
import { type Appointment, APPOINTMENT_STATUS_LABELS, DAY_OF_WEEK_LABELS, type ProfileSummary, todayInVietnam } from '@smart-clinic/shared';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { givenName, relativeDay, weekdayOf } from '../lib/format';
import type { AppNavigation } from '../nav/Tabs';
import { useProfiles, useReloadOnFocus } from '../profiles/ProfilesProvider';
import { fonts, radius, space } from '../theme';
import { themed, useColors } from '../themed';
import { Avatar } from '../ui/Avatar';
import { PrimaryButton, RoundButton } from '../ui/buttons';
import { Card, CornerArrow, Screen, Section } from '../ui/Card';
import { LoadError } from '../ui/EmptyState';
import { PressScale } from '../ui/PressScale';
import { StatusPill } from '../ui/StatusPill';
import { nextVisit } from '../visits/visits';
import { describe, NO_DOCTOR, PersonRow, VisitTile, VisitWhen } from '../visits/VisitsScreen';

export function HomeScreen() {
  const colors = useColors();
  const styles = useStyles();
  const { user, profiles, visits, failed, reload, select } = useProfiles();
  const { navigate } = useNavigation<AppNavigation>();
  useReloadOnFocus();

  const today = todayInVietnam();
  const next = visits && nextVisit(visits, today);
  const patient = profiles?.find(({ id }) => id === next?.profileId);

  function openVisits(profileId: string) {
    select(profileId);
    navigate('Visits', { profileId });
  }

  return (
    <Screen
      title={`Chào,\n${givenName(user.fullName)}!`}
      top={
        <View style={styles.top}>
          <Avatar name={user.fullName} size={56} />
          <Text style={styles.today}>
            {DAY_OF_WEEK_LABELS[weekdayOf(today)]}, {today.slice(8)}/{today.slice(5, 7)}
          </Text>
          <RoundButton icon="gear" label="Cài đặt" onPress={() => navigate('Settings')} />
        </View>
      }
    >
      {failed ? <LoadError message="Không tải được lịch khám mới nhất." onRetry={reload} /> : null}
      {next ? (
        <NextVisit visit={next} patient={patient?.fullName ?? ''} today={today} onPress={() => navigate('Ticket', { appointmentId: next.id })} />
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
      <PrimaryButton icon="plus" label="Đặt lịch khám" onPress={() => navigate('Specialties')} />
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
  const styles = useStyles();
  return (
    <PressScale
      accessibilityLabel={['Lịch khám sắp tới', relativeDay(visit.appointmentDate, today), describe(visit), `người khám ${patient}`, visit.doctorFullName ?? NO_DOCTOR, visit.specialtyName, APPOINTMENT_STATUS_LABELS[visit.status]].filter(Boolean).join(', ')}
      accessibilityHint="Mở phiếu khám"
      onPress={onPress}
      style={styles.hero}
    >
      <View style={styles.status}>
        <StatusPill status={visit.status} />
        <Text style={styles.detail}>{relativeDay(visit.appointmentDate, today)}</Text>
      </View>
      <View style={styles.when}>
        <VisitWhen visit={visit} />
      </View>
      <PersonRow name={patient} detail="Người khám" patient />
      <PersonRow name={visit.doctorFullName ?? NO_DOCTOR} detail={visit.specialtyName ?? 'Bác sĩ'} />
      <CornerArrow />
    </PressScale>
  );
}

function PersonTile({ profile, visit, onPress }: { profile: ProfileSummary; visit?: Appointment; onPress: () => void }) {
  const styles = useStyles();
  const name = givenName(profile.fullName);
  if (visit) return <VisitTile visit={visit} title={name} detail="Sắp khám" onPress={onPress} />;

  return (
    <PressScale accessibilityLabel={`${profile.fullName}, chưa có lịch`} onPress={onPress} style={styles.tile}>
      <Avatar name={profile.fullName} size={52} tone="page" />
      <View>
        <Text numberOfLines={1} style={styles.tileName}>
          {name}
        </Text>
        <Text style={styles.detail}>Chưa có lịch</Text>
      </View>
    </PressScale>
  );
}

const useStyles = themed((colors) => ({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 8 },
  today: { flex: 1, fontFamily: fonts.medium, fontSize: 16, lineHeight: 24, color: colors.muted },
  loading: { height: 360 },
  empty: { minHeight: 280, justifyContent: 'space-between' },
  emptyTitle: { fontFamily: fonts.light, fontSize: 42, lineHeight: 54, letterSpacing: -1.5, color: colors.onDeep },
  accent: { color: colors.mint },
  onDark: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.onDeepMuted },
  hero: { gap: 8, padding: 12, paddingTop: 20, borderRadius: 36, backgroundColor: colors.card },
  status: { minHeight: 32, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, paddingLeft: 8, paddingRight: 64 },
  when: { paddingHorizontal: 8 },
  detail: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.muted },
  bleed: { marginHorizontal: -space.edge },
  row: { gap: space.gap, paddingHorizontal: space.edge },
  tile: { width: 176, minHeight: 168, justifyContent: 'space-between', gap: 16, padding: 18, borderRadius: radius.card, backgroundColor: colors.card },
  tileName: { fontFamily: fonts.medium, fontSize: 20, lineHeight: 28, letterSpacing: -0.4, color: colors.ink },
}));
