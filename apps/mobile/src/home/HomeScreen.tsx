import { useNavigation } from '@react-navigation/native';
import { type Appointment, APPOINTMENT_STATUS_LABELS, DAY_OF_WEEK_LABELS, fetchDoctor, type ProfileSummary, todayInVietnam } from '@smart-clinic/shared';
import { useCallback } from 'react';
import { Text, View } from 'react-native';

import { useDoses } from '../doses/DosesProvider';
import { formatTime, givenName, relativeDay, weekdayOf } from '../lib/format';
import { supabase } from '../lib/supabase';
import { useLoad } from '../lib/useLoad';
import type { AppNavigation } from '../nav/Tabs';
import { toneColors } from '../profiles/personTone';
import { useProfiles, useReloadOnFocus } from '../profiles/ProfilesProvider';
import { vietnamClock } from '../settings/reminders';
import { fonts, radius, space, text } from '../theme';
import { themed, useColors } from '../themed';
import { Avatar } from '../ui/Avatar';
import { PrimaryButton, RoundButton, SecondaryButton } from '../ui/buttons';
import { Card, Screen, Section } from '../ui/Card';
import { LoadError } from '../ui/EmptyState';
import { Icon } from '../ui/Icon';
import { List, ListRow } from '../ui/List';
import { PressScale } from '../ui/PressScale';
import { Skeleton } from '../ui/Skeleton';
import { nextVisit } from '../visits/visits';
import { careOf, dayLabel, describe, NO_DOCTOR } from '../visits/VisitsScreen';

const HERO_HEIGHT = 263;

export function HomeScreen() {
  const styles = useStyles();
  const { user, profiles, visits, failed, reload, select } = useProfiles();
  const { navigate } = useNavigation<AppNavigation>();
  useReloadOnFocus();

  const today = todayInVietnam();
  const next = visits ? nextVisit(visits, today) : undefined;
  const patient = profiles?.find(({ id }) => id === next?.profileId);
  const book = () => navigate('Specialties');

  function openVisits(profileId: string) {
    select(profileId);
    navigate('Visits', { profileId });
  }

  return (
    <Screen
      caption={`${DAY_OF_WEEK_LABELS[weekdayOf(today)]}, ${Number(today.slice(8))} tháng ${Number(today.slice(5, 7))}`}
      title={`Chào ${givenName(user.fullName)}`}
      action={<RoundButton icon="gear" label="Cài đặt" onPress={() => navigate('Settings')} />}
    >
      {failed ? <LoadError message="Không tải được lịch khám mới nhất." onRetry={reload} /> : null}
      {next ? (
        <NextVisit visit={next} patient={patient?.fullName ?? ''} today={today} onPress={() => navigate('Ticket', { appointmentId: next.id })} />
      ) : visits ? (
        <Card dark>
          <Text maxFontSizeMultiplier={1.4} style={styles.heading}>Chưa có lịch khám sắp tới</Text>
          <Text style={styles.onDark}>Đặt lịch cho bạn hoặc người thân, lịch sẽ hiện ở đây.</Text>
          <PrimaryButton onDark icon="plus" label="Đặt lịch khám" onPress={book} />
        </Card>
      ) : failed ? null : (
        <Skeleton label="Đang tải lịch khám" height={HERO_HEIGHT} />
      )}
      {visits && !next ? null : <SecondaryButton icon="plus" label="Đặt lịch khám" onPress={book} />}
      <NextDoses today={today} />
      {visits && profiles && profiles.length > 1 ? (
        <Section title="Cả nhà">
          <View style={styles.grid}>
            {profiles.map((profile, index) => (
              <View key={profile.id} style={styles.cell}>
                <PersonTile
                  profile={profile}
                  visit={nextVisit(
                    visits.filter(({ profileId }) => profileId === profile.id),
                    today,
                  )}
                  today={today}
                  wide={index === profiles.length - 1 && profiles.length % 2 === 1}
                  onPress={() => openVisits(profile.id)}
                />
              </View>
            ))}
          </View>
        </Section>
      ) : null}
    </Screen>
  );
}

function NextDoses({ today }: { today: string }) {
  const colors = useColors();
  const { profiles } = useProfiles();
  const { slots } = useDoses();
  const { navigate } = useNavigation<AppNavigation>();
  if (!slots?.length || !profiles) return null;

  return (
    <Section title="Thuốc sắp uống">
      <List>
        {slots.slice(0, 3).map(({ profileId, at, doseIds }) => {
          const { date, time } = vietnamClock(Date.parse(at));
          const day = relativeDay(date, today) || `${date.slice(8)}/${date.slice(5, 7)}`;
          return (
            <ListRow
              key={`${profileId}${at}`}
              title={`${time} · ${givenName(profiles.find(({ id }) => id === profileId)?.fullName ?? '')}`}
              detail={`${Date.parse(at) <= Date.now() ? 'Đến giờ uống' : day} · ${doseIds.length} thuốc`}
              leading={<Icon name="clock" color={colors.ink} size={22} />}
              trailing={<Icon name="next" color={colors.muted} />}
              onPress={() => navigate('Medications', { profileId, date })}
            />
          );
        })}
      </List>
    </Section>
  );
}

function NextVisit({ visit, patient, today, onPress }: { visit: Appointment; patient: string; today: string; onPress: () => void }) {
  const colors = useColors();
  const styles = useStyles();
  const { toneOf } = useProfiles();
  const { data: doctor } = useLoad(useCallback(() => fetchDoctor(supabase, visit.doctorId), [visit.doctorId]));
  const room = doctor?.id === visit.doctorId && doctor.roomNumber ? `Phòng ${doctor.roomNumber}` : '';
  const status = APPOINTMENT_STATUS_LABELS[visit.status];

  return (
    <Card dark>
      <View
        accessible
        accessibilityLabel={['Lịch khám sắp tới', relativeDay(visit.appointmentDate, today), describe(visit), room, `người khám ${patient}`, visit.doctorFullName ?? NO_DOCTOR, visit.specialtyName, status].filter(Boolean).join(', ')}
        style={styles.info}
      >
        <View style={styles.status}>
          <Text style={styles.strong}>{dayLabel(visit.appointmentDate, today)}</Text>
          <View style={styles.badge}>
            {visit.status === 'CONFIRMED' ? <Icon name="check" color={colors.onDeepMuted} size={16} /> : null}
            <Text style={styles.statusText}>{status}</Text>
          </View>
        </View>
        <View style={styles.when}>
          <Text maxFontSizeMultiplier={1.3} style={styles.time}>
            {formatTime(visit.slotStartTime)}
          </Text>
          {room ? <Text maxFontSizeMultiplier={1.4} style={styles.heading}>{room}</Text> : null}
        </View>
        <View style={styles.person}>
          <Avatar name={patient} tone={toneOf(visit.profileId)} />
          <View style={styles.personText}>
            <Text style={styles.strong}>{patient}</Text>
            <Text style={styles.statusText}>{careOf(visit)}</Text>
          </View>
        </View>
      </View>
      <PrimaryButton onDark icon="ticket" label="Mở phiếu khám" onPress={onPress} />
    </Card>
  );
}

type PersonTileProps = { profile: ProfileSummary; visit?: Appointment; today: string; wide: boolean; onPress: () => void };

function PersonTile({ profile, visit, today, wide, onPress }: PersonTileProps) {
  const colors = useColors();
  const styles = useStyles();
  const tone = useProfiles().toneOf(profile.id);
  const { backgroundColor, color } = toneColors(colors, tone);

  return (
    <PressScale
      accessibilityLabel={`${profile.fullName}, ${visit ? `sắp khám ${describe(visit)}` : 'chưa có lịch'}`}
      onPress={onPress}
      style={[styles.tile, wide && styles.wide, { backgroundColor }]}
    >
      <Avatar name={profile.fullName} tone={tone} onCard />
      <View style={wide && styles.personText}>
        <Text style={[styles.tileName, { color }]}>{givenName(profile.fullName)}</Text>
        <Text style={[styles.tileWhen, { color }]}>{visit ? shortWhen(visit, today) : 'Chưa có lịch'}</Text>
      </View>
    </PressScale>
  );
}

function shortWhen(visit: Appointment, today: string) {
  const date = visit.appointmentDate;
  const soon = Date.parse(date) - Date.parse(today) < 7 * 86_400_000;
  const day = relativeDay(date, today) || (soon ? DAY_OF_WEEK_LABELS[weekdayOf(date)] : `${date.slice(8)}/${date.slice(5, 7)}`);
  return `${day}, ${formatTime(visit.slotStartTime)}`;
}

const useStyles = themed((colors) => ({
  info: { gap: space.lg },
  status: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  badge: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  when: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: space.md, marginTop: -space.md },
  time: { ...text.number, color: colors.onDeep },
  heading: { ...text.heading, color: colors.onDeep },
  strong: { ...text.body, fontFamily: fonts.bold, color: colors.onDeep },
  statusText: { ...text.caption, color: colors.onDeepMuted },
  onDark: { ...text.body, color: colors.onDeepMuted },
  person: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginBottom: space.sm },
  personText: { flex: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  cell: { flexGrow: 1, flexBasis: '45%' },
  tile: { minHeight: 132, justifyContent: 'space-between', gap: space.md, padding: space.lg, borderRadius: radius.card },
  wide: { minHeight: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start' },
  tileName: { ...text.body, fontFamily: fonts.bold },
  tileWhen: { ...text.caption },
}));
