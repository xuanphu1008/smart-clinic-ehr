import { useNavigation } from '@react-navigation/native';
import { type Appointment, DAY_OF_WEEK_LABELS, todayInVietnam } from '@smart-clinic/shared';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { formatTime, relativeDay, weekdayOf } from '../lib/format';
import type { AppNavigation } from '../nav/Tabs';
import { useProfiles, useReloadOnFocus } from '../profiles/ProfilesProvider';
import { ProfileSwitcher } from '../profiles/ProfileSwitcher';
import { colors, fonts, radius, space } from '../theme';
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

const describe = (visit: Appointment) => `ngày ${dayOf(visit)} ${monthOf(visit)} năm ${visit.appointmentDate.slice(0, 4)}, ${formatTime(visit.slotStartTime)}`;

export function VisitsScreen() {
  const { selected, visits, failed, reload } = useProfiles();
  const { navigate } = useNavigation<AppNavigation>();
  useReloadOnFocus();

  const today = todayInVietnam();
  const mine = visits?.filter(({ profileId }) => profileId === selected?.id);
  const { upcoming, past } = splitVisits(mine ?? [], today);
  const [next, ...later] = upcoming;
  const open = (visit: Appointment) => navigate('Ticket', { appointmentId: visit.id });

  return (
    <Screen title="Lịch khám" caption={selected && `Hồ sơ của ${selected.fullName}`} action={<RoundButton primary icon="plus" label="Đặt lịch khám" onPress={() => navigate('Specialties')} />}>
      <ProfileSwitcher />
      {failed ? <LoadError message="Không tải được lịch khám mới nhất." onRetry={reload} /> : null}
      {!mine && !failed ? <ActivityIndicator accessibilityLabel="Đang tải lịch khám" color={colors.ink} style={styles.loading} /> : null}
      {next ? (
        <View style={styles.next}>
          <View style={styles.status}>
            <StatusPill status={next.status} />
            <Text style={styles.detail}>{relativeDay(next.appointmentDate, today)}</Text>
          </View>
          <VisitWhen visit={next} />
          <PersonRow name={next.doctorFullName ?? NO_DOCTOR} detail={next.specialtyName ?? 'Bác sĩ'} surface="card" />
          <PrimaryButton icon="ticket" label="Mở phiếu khám" onPress={() => open(next)} />
        </View>
      ) : mine ? (
        <EmptyState title="Chưa có lịch khám sắp tới" detail="Lịch bạn đặt cho người này sẽ hiện ở đây." />
      ) : null}
      {later.length ? (
        <Section title="Sau đó">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.row}>
            {later.map((visit) => (
              <VisitTile key={visit.id} visit={visit} title={visit.specialtyName ?? 'Khám bệnh'} detail={visit.doctorFullName ?? NO_DOCTOR} onPress={() => open(visit)} />
            ))}
          </ScrollView>
        </Section>
      ) : null}
      {mine ? (
        <Section title="Đã qua">
          {past.length ? past.map((visit) => <PastVisit key={visit.id} visit={visit} onPress={() => open(visit)} />) : <EmptyState title="Chưa có lần khám nào" />}
        </Section>
      ) : null}
    </Screen>
  );
}

export function VisitWhen({ visit, range }: { visit: Appointment; range?: boolean }) {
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

function PastVisit({ visit, onPress }: { visit: Appointment; onPress: () => void }) {
  return (
    <PressScale onPress={onPress} style={styles.past}>
      <View style={styles.pastDate}>
        <Text maxFontSizeMultiplier={1.1} style={styles.pastDay}>
          {dayOf(visit)}
        </Text>
        <Text maxFontSizeMultiplier={1.1} style={styles.pastMonth}>
          {visit.appointmentDate.slice(5, 7)}/{visit.appointmentDate.slice(0, 4)}
        </Text>
      </View>
      <View style={styles.pastInfo}>
        <Text style={styles.name}>{visit.doctorFullName ?? NO_DOCTOR}</Text>
        <Text style={styles.detail}>{visit.specialtyName ?? 'Khám bệnh'}</Text>
        <StatusPill status={visit.status} />
      </View>
    </PressScale>
  );
}

const styles = StyleSheet.create({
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
});
