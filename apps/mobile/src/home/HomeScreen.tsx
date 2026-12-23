import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { type Appointment, DAY_OF_WEEK_LABELS, fetchAppointments, todayInVietnam } from '@smart-clinic/shared';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet, Text, View } from 'react-native';

import { formatTime, givenName, relativeDay, weekdayOf } from '../lib/format';
import { supabase, webUrl } from '../lib/supabase';
import type { TabParams } from '../nav/Tabs';
import { useProfiles } from '../profiles/ProfilesProvider';
import { colors, fonts, radius, space } from '../theme';
import { PrimaryButton } from '../ui/buttons';
import { Card, Screen } from '../ui/Card';
import { LoadError } from '../ui/EmptyState';
import { Icon, type IconName } from '../ui/Icon';
import { PressScale } from '../ui/PressScale';
import { StatusPill } from '../ui/StatusPill';
import { nextVisit } from '../visits/visits';

export function HomeScreen() {
  const { user, profiles, failed: profilesFailed, reload } = useProfiles();
  const { navigate } = useNavigation<BottomTabNavigationProp<TabParams>>();
  const [visits, setVisits] = useState<Appointment[] | null>(null);
  const [visitsFailed, setVisitsFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useFocusEffect(reload);
  useFocusEffect(
    useCallback(() => {
      if (!profiles) return;
      let current = true;
      fetchAppointments(
        supabase,
        profiles.map(({ id }) => id),
      ).then(
        (next) => {
          if (!current) return;
          setVisits(next);
          setVisitsFailed(false);
        },
        (error) => {
          if (!current) return;
          console.warn(error);
          setVisitsFailed(true);
        },
      );
      return () => {
        current = false;
      };
    }, [profiles, attempt]),
  );

  const failed = profilesFailed || visitsFailed;
  const next = visits && nextVisit(visits, todayInVietnam());

  function retry() {
    reload();
    setAttempt((count) => count + 1);
  }

  return (
    <Screen title={`Chào ${givenName(user.fullName)}`}>
      {failed ? <LoadError message="Không tải được lịch khám mới nhất." onRetry={retry} /> : null}
      {next ? (
        <NextVisit visit={next} patient={profiles?.find(({ id }) => id === next.profileId)?.fullName ?? ''} />
      ) : visits ? (
        <Card dark>
          <Text style={styles.empty}>Chưa có lịch khám sắp tới</Text>
          <Text style={styles.onDark}>Lịch khám của cả nhà sẽ hiện ở đây.</Text>
        </Card>
      ) : failed ? null : (
        <ActivityIndicator accessibilityLabel="Đang tải lịch khám" color={colors.ink} style={styles.loading} />
      )}
      <PrimaryButton label="Đặt lịch trên trang web" onPress={() => Linking.openURL(`${webUrl}/patient/appointments/new`)} />
      <View style={styles.shortcuts}>
        <Shortcut icon="calendar" title="Lịch khám" onPress={() => navigate('Visits')} />
        <Shortcut icon="heart" title="Sức khỏe" onPress={() => navigate('Health')} />
      </View>
    </Screen>
  );
}

function NextVisit({ visit, patient }: { visit: Appointment; patient: string }) {
  const [, month, day] = visit.appointmentDate.split('-');
  const weekday = DAY_OF_WEEK_LABELS[weekdayOf(visit.appointmentDate)];
  const relative = relativeDay(visit.appointmentDate, todayInVietnam());

  return (
    <View accessible>
      <Card dark>
        <View style={styles.top}>
          <Text style={styles.overline}>Lịch khám gần nhất</Text>
          <StatusPill status={visit.status} />
        </View>
        <View style={styles.when}>
          <Text maxFontSizeMultiplier={1.3} style={styles.day}>
            {day}
          </Text>
          <View style={styles.date}>
            <Text style={styles.strong}>{relative ? `${relative}, ${weekday}` : weekday}</Text>
            <Text style={styles.onDark}>Tháng {Number(month)}</Text>
          </View>
          <Text maxFontSizeMultiplier={1.3} style={styles.time}>
            {formatTime(visit.slotStartTime)}
          </Text>
        </View>
        <View style={styles.rule} />
        <View>
          <Text style={styles.onDark}>Người khám</Text>
          <Text style={styles.strong}>{patient}</Text>
        </View>
        <View>
          <Text style={styles.onDark}>{visit.specialtyName ?? 'Bác sĩ'}</Text>
          <Text style={styles.strong}>{visit.doctorFullName ?? 'Chưa có tên bác sĩ'}</Text>
        </View>
      </Card>
    </View>
  );
}

function Shortcut({ icon, title, onPress }: { icon: IconName; title: string; onPress: () => void }) {
  return (
    <View style={styles.shortcut}>
      <PressScale onPress={onPress} style={styles.shortcutCard}>
        <View style={styles.badge}>
          <Icon name={icon} color={colors.ink} size={22} />
        </View>
        <Text style={styles.shortcutTitle}>{title}</Text>
      </PressScale>
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { height: 200 },
  empty: { fontFamily: fonts.light, fontSize: 32, lineHeight: 44, letterSpacing: -0.5, color: colors.onDeep },
  onDark: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.onDeepMuted },
  strong: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 26, color: colors.onDeep },
  top: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  overline: { fontFamily: fonts.medium, fontSize: 16, color: colors.mint },
  when: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 14 },
  day: { fontFamily: fonts.light, fontSize: 72, lineHeight: 90, letterSpacing: -3, color: colors.onDeep },
  date: { flex: 1, minWidth: 110 },
  time: { fontFamily: fonts.light, fontSize: 40, lineHeight: 52, letterSpacing: -1, color: colors.mint },
  rule: { height: 1, backgroundColor: colors.teal, opacity: 0.45 },
  shortcuts: { flexDirection: 'row', gap: space.gap },
  shortcut: { flex: 1 },
  shortcutCard: { minHeight: 132, justifyContent: 'space-between', gap: 16, padding: 20, borderRadius: radius.card, backgroundColor: colors.card },
  badge: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.page },
  shortcutTitle: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 25, color: colors.ink },
});
