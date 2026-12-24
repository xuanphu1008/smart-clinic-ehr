import { type RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { type Appointment, APPOINTMENT_STATUS_LABELS, DAY_OF_WEEK_LABELS, todayInVietnam } from '@smart-clinic/shared';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { formatTime, givenName, relativeDay, weekdayOf } from '../lib/format';
import type { AppNavigation, TabParams } from '../nav/Tabs';
import { useProfiles, useReloadOnFocus } from '../profiles/ProfilesProvider';
import { ProfilePills } from '../profiles/ProfileSwitcher';
import { fonts, radius, space } from '../theme';
import { themed, useColors } from '../themed';
import { Avatar } from '../ui/Avatar';
import { PrimaryButton, RoundButton } from '../ui/buttons';
import { Screen, Section } from '../ui/Card';
import { EmptyState, LoadError } from '../ui/EmptyState';
import { PressScale } from '../ui/PressScale';
import { StatusPill } from '../ui/StatusPill';
import { splitVisits } from './visits';

export const NO_DOCTOR = 'Chưa có tên bác sĩ';

export const dayOf = (visit: Appointment) => visit.appointmentDate.slice(8);
export const monthOf = (visit: Appointment) => `Tháng ${Number(visit.appointmentDate.slice(5, 7))}`;

export const describe = (visit: Appointment) => `ngày ${dayOf(visit)} ${monthOf(visit)} năm ${visit.appointmentDate.slice(0, 4)}, ${formatTime(visit.slotStartTime)}`;

export function VisitsScreen() {
  const colors = useColors();
  const styles = useStyles();
  const { profiles, visits, failed, reload, select } = useProfiles();
  const { params } = useRoute<RouteProp<TabParams, 'Visits'>>();
  const { navigate } = useNavigation<AppNavigation>();
  useReloadOnFocus();

  const today = todayInVietnam();
  const several = !!profiles && profiles.length > 1;
  const person = several ? profiles.find(({ id }) => id === params?.profileId) : profiles?.[0];
  const shown = person ? visits?.filter(({ profileId }) => profileId === person.id) : visits;
  const { upcoming, past } = splitVisits(shown ?? [], today);
  const [next, ...later] = upcoming;
  const book = () => navigate('Specialties');
  const open = (visit: Appointment) => navigate('Ticket', { appointmentId: visit.id });
  const patientOf = (visit: Appointment) => (person ? undefined : profiles?.find(({ id }) => id === visit.profileId)?.fullName);

  function filter(profileId: string) {
    if (profileId) select(profileId);
    navigate('Visits', { profileId: profileId || undefined });
  }

  return (
    <Screen title="Lịch khám" caption={person ? `Hồ sơ của ${person.fullName}` : profiles ? 'Lịch của cả nhà' : undefined} action={<RoundButton primary icon="plus" label="Đặt lịch khám" onPress={book} />}>
      {several ? (
        <ProfilePills profiles={profiles} everyone="Cả nhà" selectedId={person?.id ?? ''} onSelect={filter} describe={(name) => `Xem lịch của ${name}`} />
      ) : null}
      {failed ? <LoadError message="Không tải được lịch khám mới nhất." onRetry={reload} /> : null}
      {!shown && !failed ? <ActivityIndicator accessibilityLabel="Đang tải lịch khám" color={colors.ink} style={styles.loading} /> : null}
      {next ? (
        <View style={styles.next}>
          <View style={styles.status}>
            <StatusPill status={next.status} />
            <Text style={styles.detail}>{relativeDay(next.appointmentDate, today)}</Text>
          </View>
          <VisitWhen visit={next} />
          {patientOf(next) ? <PersonRow name={patientOf(next) ?? ''} detail="Người khám" surface="card" patient /> : null}
          <PersonRow name={next.doctorFullName ?? NO_DOCTOR} detail={next.specialtyName ?? 'Bác sĩ'} surface="card" />
          <PrimaryButton icon="ticket" label="Mở phiếu khám" onPress={() => open(next)} />
        </View>
      ) : !shown ? null : person && !person.isOwner ? (
        <EmptyState title="Chưa có lịch khám sắp tới" detail="Bạn chỉ xem được hồ sơ này. Lịch do chủ hồ sơ đặt sẽ hiện ở đây." />
      ) : (
        <EmptyState title="Chưa có lịch khám sắp tới" detail={person ? 'Lịch bạn đặt cho người này sẽ hiện ở đây.' : 'Lịch của bạn và người thân sẽ hiện ở đây.'}>
          <PrimaryButton icon="plus" label="Đặt lịch khám" onPress={book} />
        </EmptyState>
      )}
      {later.length ? (
        <Section title="Sau đó">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.row}>
            {later.map((visit) => (
              <VisitTile key={visit.id} visit={visit} title={visit.specialtyName ?? 'Khám bệnh'} detail={[givenName(patientOf(visit) ?? ''), visit.doctorFullName ?? NO_DOCTOR].filter(Boolean).join(' · ')} onPress={() => open(visit)} />
            ))}
          </ScrollView>
        </Section>
      ) : null}
      {shown ? (
        <Section title="Đã qua">
          {past.length ? past.map((visit) => <PastVisit key={visit.id} visit={visit} patient={patientOf(visit)} onPress={() => open(visit)} />) : <EmptyState title="Chưa có lần khám nào" />}
        </Section>
      ) : null}
    </Screen>
  );
}

export function VisitWhen({ visit, range }: { visit: Appointment; range?: boolean }) {
  const styles = useStyles();
  const time = formatTime(visit.slotStartTime);
  return (
    <View accessible style={styles.when}>
      <Text maxFontSizeMultiplier={1.1} style={styles.day}>
        {dayOf(visit)}
      </Text>
      <View style={styles.date}>
        <Text maxFontSizeMultiplier={1.2} style={styles.month}>
          {monthOf(visit)}
        </Text>
        <Text maxFontSizeMultiplier={1.3} style={styles.time}>
          {range ? `${time} đến ${formatTime(visit.slotEndTime)}\n` : `${time} · `}
          {DAY_OF_WEEK_LABELS[weekdayOf(visit.appointmentDate)]}
        </Text>
      </View>
    </View>
  );
}

export function PersonRow({ name, detail, surface = 'page', patient }: { name: string; detail: string; surface?: 'page' | 'card'; patient?: boolean }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View accessible style={[styles.person, { backgroundColor: colors[surface] }]}>
      <Avatar name={name} tone={patient ? 'mint' : surface === 'page' ? 'card' : 'page'} />
      <View style={styles.personText}>
        <Text style={styles.detail}>{detail}</Text>
        <Text style={styles.name}>{name}</Text>
      </View>
    </View>
  );
}

export function VisitTile({ visit, title, detail, onPress }: { visit: Appointment; title: string; detail: string; onPress: () => void }) {
  const styles = useStyles();
  return (
    <PressScale accessibilityLabel={`${title}, ${detail}, ${describe(visit)}`} onPress={onPress} style={styles.tile}>
      <View style={styles.tileWhen}>
        <Text maxFontSizeMultiplier={1.1} style={styles.tileDay}>
          {dayOf(visit)}
        </Text>
        <Text maxFontSizeMultiplier={1.1} style={styles.tileDate}>
          {monthOf(visit)}
          {'\n'}
          {formatTime(visit.slotStartTime)}
        </Text>
      </View>
      <View>
        <Text numberOfLines={1} style={styles.tileName}>
          {title}
        </Text>
        <Text numberOfLines={2} style={styles.tileDetail}>
          {detail}
        </Text>
      </View>
    </PressScale>
  );
}

function PastVisit({ visit, patient, onPress }: { visit: Appointment; patient?: string; onPress: () => void }) {
  const styles = useStyles();
  return (
    <PressScale
      accessibilityLabel={[patient, visit.doctorFullName ?? NO_DOCTOR, visit.specialtyName, describe(visit), APPOINTMENT_STATUS_LABELS[visit.status]].filter(Boolean).join(', ')}
      accessibilityHint="Mở phiếu khám"
      onPress={onPress}
      style={styles.past}
    >
      <View style={styles.pastDate}>
        <Text maxFontSizeMultiplier={1.1} style={styles.pastDay}>
          {dayOf(visit)}
        </Text>
        <Text maxFontSizeMultiplier={1.1} style={styles.pastMonth}>
          {visit.appointmentDate.slice(5, 7)}/{visit.appointmentDate.slice(0, 4)}
        </Text>
      </View>
      <View style={styles.pastInfo}>
        {patient ? <Text style={styles.detail}>{patient}</Text> : null}
        <Text style={styles.name}>{visit.doctorFullName ?? NO_DOCTOR}</Text>
        <Text style={styles.detail}>{visit.specialtyName ?? 'Khám bệnh'}</Text>
        <StatusPill status={visit.status} />
      </View>
    </PressScale>
  );
}

const useStyles = themed((colors) => ({
  loading: { height: 200 },
  next: { gap: 8, marginTop: 12 },
  status: { minHeight: 32, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  detail: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.muted },
  name: { fontFamily: fonts.medium, fontSize: 17, lineHeight: 25, color: colors.ink },
  when: { flexDirection: 'row', alignItems: 'flex-end', gap: 14, paddingBottom: 8 },
  day: { marginLeft: -4, fontFamily: fonts.light, fontSize: 116, lineHeight: 128, letterSpacing: -7, color: colors.ink },
  date: { flex: 1, paddingBottom: 20 },
  month: { fontFamily: fonts.body, fontSize: 28, lineHeight: 36, letterSpacing: -1, color: colors.ink },
  time: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 24, color: colors.ink },
  person: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8, paddingRight: 20, borderRadius: 32 },
  personText: { flex: 1 },
  bleed: { marginHorizontal: -space.edge },
  row: { gap: space.gap, paddingHorizontal: space.edge },
  tile: { width: 176, minHeight: 168, justifyContent: 'space-between', gap: 16, padding: 18, borderRadius: radius.card, backgroundColor: colors.deep },
  tileWhen: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tileDay: { fontFamily: fonts.light, fontSize: 52, lineHeight: 62, letterSpacing: -3, color: colors.mint },
  tileDate: { flex: 1, fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, color: colors.onDeep },
  tileName: { fontFamily: fonts.medium, fontSize: 20, lineHeight: 28, letterSpacing: -0.4, color: colors.onDeep },
  tileDetail: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.onDeepMuted },
  past: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 18, borderRadius: radius.card, backgroundColor: colors.card },
  pastDate: { minWidth: 72 },
  pastDay: { fontFamily: fonts.light, fontSize: 40, lineHeight: 48, letterSpacing: -2, color: colors.ink },
  pastMonth: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
  pastInfo: { flex: 1, gap: 4 },
}));
