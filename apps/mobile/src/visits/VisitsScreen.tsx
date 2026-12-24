import { type RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { type Appointment, APPOINTMENT_STATUS_LABELS, DAY_OF_WEEK_LABELS, todayInVietnam } from '@smart-clinic/shared';
import { Text, View } from 'react-native';

import { formatDate, formatTime, givenName, relativeDay, weekdayOf } from '../lib/format';
import type { AppNavigation, TabParams } from '../nav/Tabs';
import type { Tone } from '../profiles/personTone';
import { useProfiles, useReloadOnFocus } from '../profiles/ProfilesProvider';
import { ProfilePills } from '../profiles/ProfileSwitcher';
import { fonts, radius, space, text } from '../theme';
import { themed, useColors } from '../themed';
import { Avatar } from '../ui/Avatar';
import { PrimaryButton, SecondaryButton } from '../ui/buttons';
import { Screen, Section } from '../ui/Card';
import { EmptyState, LoadError } from '../ui/EmptyState';
import { Icon } from '../ui/Icon';
import { List, ListRow } from '../ui/List';
import { Skeleton } from '../ui/Skeleton';
import { StatusPill } from '../ui/StatusPill';
import { groupByDay, splitVisits } from './visits';

export const NO_DOCTOR = 'Chưa có tên bác sĩ';

export const dayOf = (visit: Appointment) => visit.appointmentDate.slice(8);
export const monthOf = (visit: Appointment) => `Tháng ${Number(visit.appointmentDate.slice(5, 7))}`;

export const describe = (visit: Appointment) => `ngày ${dayOf(visit)} ${monthOf(visit)} năm ${visit.appointmentDate.slice(0, 4)}, ${formatTime(visit.slotStartTime)}`;

export const dayLabel = (date: string, today: string) => `${relativeDay(date, today) || DAY_OF_WEEK_LABELS[weekdayOf(date)]}, ${date.slice(8)}/${date.slice(5, 7)}`;

export const doctorLabel = (name: string | null) => (!name ? NO_DOCTOR : name.startsWith('BS') ? name : `BS. ${name}`);

export const careOf = (visit: Appointment) => `${visit.specialtyName ?? 'Khám bệnh'} · ${doctorLabel(visit.doctorFullName)}`;

const DIVIDER_AFTER_TIME = space.lg;
const DIVIDER_AFTER_AVATAR = 80;

export function VisitsScreen() {
  const styles = useStyles();
  const { profiles, visits, failed, reload, select, toneOf } = useProfiles();
  const { params } = useRoute<RouteProp<TabParams, 'Visits'>>();
  const { navigate } = useNavigation<AppNavigation>();
  useReloadOnFocus();

  const today = todayInVietnam();
  const several = !!profiles && profiles.length > 1;
  const person = several ? profiles.find(({ id }) => id === params?.profileId) : profiles?.[0];
  const shown = person ? visits?.filter(({ profileId }) => profileId === person.id) : visits;
  const { upcoming, past } = splitVisits(shown ?? [], today);
  const book = () => navigate('Specialties');
  const open = (visit: Appointment) => navigate('Ticket', { appointmentId: visit.id });
  const patientOf = (visit: Appointment) => profiles?.find(({ id }) => id === visit.profileId)?.fullName ?? '';
  const labelOf = (visit: Appointment) =>
    [patientOf(visit), visit.doctorFullName ?? NO_DOCTOR, visit.specialtyName, describe(visit), APPOINTMENT_STATUS_LABELS[visit.status]].filter(Boolean).join(', ');

  function filter(profileId: string) {
    if (profileId) select(profileId);
    navigate('Visits', { profileId: profileId || undefined });
  }

  return (
    <Screen
      title="Lịch khám"
      caption={!several && person && !person.isOwner ? `Hồ sơ của ${person.fullName}` : undefined}
      action={<SecondaryButton compact icon="plus" label="Đặt lịch" accessibilityLabel="Đặt lịch khám" onPress={book} />}
    >
      {several ? (
        <ProfilePills profiles={profiles} everyone="Cả nhà" selectedId={person?.id ?? ''} onSelect={filter} describe={(name) => `Xem lịch của ${name}`} />
      ) : null}
      {failed ? <LoadError message="Không tải được lịch khám mới nhất." onRetry={reload} /> : null}
      {!shown && !failed ? <Skeleton label="Đang tải lịch khám" height={72} count={3} /> : null}
      {groupByDay(upcoming).map((day) => (
        <View key={day.date} style={styles.day}>
          <Text accessibilityRole="header" style={styles.dayName}>
            {dayLabel(day.date, today)}
          </Text>
          <List inset={person ? DIVIDER_AFTER_TIME : DIVIDER_AFTER_AVATAR}>
            {day.visits.map((visit) => (
              <UpcomingRow
                key={visit.id}
                visit={visit}
                patient={person ? undefined : { name: patientOf(visit), tone: toneOf(visit.profileId) }}
                label={labelOf(visit)}
                onPress={() => open(visit)}
              />
            ))}
          </List>
        </View>
      ))}
      {upcoming.length || !shown ? null : person && !person.isOwner ? (
        <EmptyState title="Chưa có lịch khám sắp tới" detail="Bạn chỉ xem được hồ sơ này. Lịch do chủ hồ sơ đặt sẽ hiện ở đây." />
      ) : (
        <EmptyState title="Chưa có lịch khám sắp tới" detail={person ? 'Lịch bạn đặt cho người này sẽ hiện ở đây.' : 'Lịch của bạn và người thân sẽ hiện ở đây.'}>
          <PrimaryButton icon="plus" label="Đặt lịch khám" onPress={book} />
        </EmptyState>
      )}
      {shown ? (
        <Section title="Đã qua">
          {past.length ? (
            <List>
              {past.map((visit) => (
                <PastRow key={visit.id} visit={visit} patient={patientOf(visit)} label={labelOf(visit)} onPress={() => open(visit)} />
              ))}
            </List>
          ) : (
            <EmptyState title="Chưa có lần khám nào" />
          )}
        </Section>
      ) : null}
    </Screen>
  );
}

type UpcomingRowProps = { visit: Appointment; patient?: { name: string; tone: Tone }; label: string; onPress: () => void };

function UpcomingRow({ visit, patient, label, onPress }: UpcomingRowProps) {
  const styles = useStyles();
  return (
    <ListRow
      title={patient ? patient.name : (visit.specialtyName ?? 'Khám bệnh')}
      detail={patient ? careOf(visit) : doctorLabel(visit.doctorFullName)}
      leading={
        <>
          <Text style={styles.time}>{formatTime(visit.slotStartTime)}</Text>
          {patient ? <Avatar name={patient.name} tone={patient.tone} /> : null}
        </>
      }
      accessibilityLabel={label}
      accessibilityHint="Mở phiếu khám"
      onPress={onPress}
    >
      {visit.status === 'CONFIRMED' ? null : <StatusPill status={visit.status} />}
    </ListRow>
  );
}

function PastRow({ visit, patient, label, onPress }: { visit: Appointment; patient: string; label: string; onPress: () => void }) {
  const colors = useColors();
  return (
    <ListRow
      title={careOf(visit)}
      detail={[givenName(patient), formatDate(visit.appointmentDate), APPOINTMENT_STATUS_LABELS[visit.status]].filter(Boolean).join(' · ')}
      trailing={<Icon name="next" color={colors.muted} />}
      accessibilityLabel={label}
      accessibilityHint="Mở phiếu khám"
      onPress={onPress}
    />
  );
}

export function VisitWhen({ visit, range }: { visit: Appointment; range?: boolean }) {
  const styles = useStyles();
  const time = formatTime(visit.slotStartTime);
  return (
    <View accessible style={styles.when}>
      <Text maxFontSizeMultiplier={1.1} style={styles.dayNumber}>
        {dayOf(visit)}
      </Text>
      <View style={styles.date}>
        <Text maxFontSizeMultiplier={1.2} style={styles.month}>
          {monthOf(visit)}
        </Text>
        <Text maxFontSizeMultiplier={1.3} style={styles.clock}>
          {range ? `${time} đến ${formatTime(visit.slotEndTime)}\n` : `${time} · `}
          {DAY_OF_WEEK_LABELS[weekdayOf(visit.appointmentDate)]}
        </Text>
      </View>
    </View>
  );
}

export function PersonRow({ name, detail, tone }: { name: string; detail: string; tone?: Tone }) {
  const styles = useStyles();
  return (
    <View accessible style={styles.person}>
      <Avatar name={name} tone={tone} />
      <View style={styles.personText}>
        <Text style={styles.detail}>{detail}</Text>
        <Text style={styles.name}>{name}</Text>
      </View>
    </View>
  );
}

const useStyles = themed((colors) => ({
  day: { gap: space.sm, marginTop: space.md },
  dayName: { ...text.caption, fontFamily: fonts.bold, color: colors.muted },
  time: { ...text.body, minWidth: 52, fontFamily: fonts.bold, color: colors.ink },
  detail: { ...text.caption, color: colors.muted },
  name: { ...text.body, fontFamily: fonts.medium, color: colors.ink },
  when: { flexDirection: 'row', alignItems: 'flex-end', gap: 14, paddingBottom: 8 },
  dayNumber: { marginLeft: -4, fontFamily: fonts.light, fontSize: 116, lineHeight: 128, letterSpacing: -7, color: colors.ink },
  date: { flex: 1, paddingBottom: 20 },
  month: { fontFamily: fonts.body, fontSize: 28, lineHeight: 36, letterSpacing: -1, color: colors.ink },
  clock: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 24, color: colors.ink },
  person: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8, paddingRight: 20, borderRadius: radius.pill, backgroundColor: colors.page },
  personText: { flex: 1 },
}));
