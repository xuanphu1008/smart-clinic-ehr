import { type RouteProp, useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { fetchDoctors, todayInVietnam } from '@smart-clinic/shared';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, type ScrollViewInstance, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { formatTime } from '../lib/format';
import { supabase } from '../lib/supabase';
import { useLoad } from '../lib/useLoad';
import type { AppNavigation, RootParams } from '../nav/Tabs';
import { useProfiles } from '../profiles/ProfilesProvider';
import { usePreferences } from '../settings/PreferencesProvider';
import { BlockedNotice, useReminderPermission } from '../settings/reminderPermission';
import { upcomingReminders } from '../settings/reminders';
import { fonts, radius, space, text } from '../theme';
import { themed, useColors } from '../themed';
import { Avatar } from '../ui/Avatar';
import { BackButton, PrimaryButton, SecondaryButton, TextButton } from '../ui/buttons';
import { Card, Screen } from '../ui/Card';
import { EmptyState, LoadError } from '../ui/EmptyState';
import { Icon } from '../ui/Icon';
import { insetAfter, List, ListRow, ValueRow } from '../ui/List';
import { Notice } from '../ui/Notice';
import { Skeleton, SkeletonList } from '../ui/Skeleton';
import { StatusPill } from '../ui/StatusPill';
import { CancelSheet } from './CancelSheet';
import { isUpcoming } from './visits';
import { dayLabel, doctorLabel, NO_DOCTOR } from './VisitsScreen';

const POLL_MS = 5000;

const loadDoctors = () => fetchDoctors(supabase);

export function TicketScreen() {
  const colors = useColors();
  const styles = useStyles();
  const { preferences, update } = usePreferences();
  const permission = useReminderPermission();
  const { params } = useRoute<RouteProp<RootParams, 'Ticket'>>();
  const { navigate } = useNavigation<AppNavigation>();
  const { profiles, visits, failed, reload, select, toneOf } = useProfiles();
  const [cancelling, setCancelling] = useState(false);
  const [notice, setNotice] = useState(params.notice);
  const { data: doctors } = useLoad(loadDoctors);

  const visit = visits?.find(({ id }) => id === params.appointmentId);
  const patient = profiles?.find(({ id }) => id === visit?.profileId);
  const today = todayInVietnam();
  const upcoming = !!visit && isUpcoming(visit, today);
  const live = upcoming && visit.appointmentDate === today;
  const doctor = doctors?.find(({ id }) => id === visit?.doctorId);
  const room = upcoming ? doctor?.roomNumber : null;
  const called = live && visit.status === 'IN_CONSULTATION';
  const seen = useRef(visit?.status);
  const page = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    if (called && seen.current && seen.current !== visit.status) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    seen.current = visit?.status;
  }, [called, visit?.status]);

  const offered =
    !!params.notice &&
    !!visit &&
    !!patient?.isOwner &&
    !preferences.remindDay &&
    !preferences.remindHours &&
    upcomingReminders({ visits: [visit], ownedIds: [visit.profileId], preferences: { remindDay: true, remindHours: true }, now: Date.now() }).length > 0;

  async function remind() {
    if (!(await permission.ask())) return;
    update({ remindDay: true, remindHours: true });
    setNotice('Đã bật nhắc lịch khám. Đổi trong Cài đặt.');
  }

  function cancelled() {
    setNotice('Đã hủy lịch khám.');
    page.current?.scrollTo({ y: 0, animated: false });
  }

  function bookAgain() {
    if (!visit || !doctor) return;
    select(visit.profileId);
    navigate('Slots', { doctor, again: true });
  }

  useFocusEffect(
    useCallback(() => {
      let timer: ReturnType<typeof setTimeout>;
      let focused = true;
      async function refresh() {
        if (AppState.currentState === 'active') await reload();
        if (focused && live) timer = setTimeout(refresh, POLL_MS);
      }
      void refresh();
      return () => {
        focused = false;
        clearTimeout(timer);
      };
    }, [reload, live]),
  );

  const day = visit ? dayLabel(visit.appointmentDate, today) : '';
  const date = visit && visit.appointmentDate.slice(0, 4) !== today.slice(0, 4) ? `${day}/${visit.appointmentDate.slice(0, 4)}` : day;
  const queueShown = live && !called && visit.queueNumber !== null;
  const facts = visit
    ? [
        visit.status !== 'CONFIRMED' && (
          <ValueRow key="code" label="Mã phiếu" value={visit.bookingCode} accessibilityLabel={spell(visit.bookingCode)} />
        ),
        visit.queueNumber !== null && !queueShown && <ValueRow key="queue" label="Số thứ tự" value={String(visit.queueNumber)} />,
        !!visit.symptomsNote && <Note key="note" label="Ghi chú triệu chứng" text={visit.symptomsNote} />,
        !!visit.cancelReason && <Note key="reason" label="Lý do hủy" text={visit.cancelReason} />,
      ].filter(Boolean)
    : [];

  return (
    <Screen
      scroll={{ ref: page }}
      top={<BackButton label="Phiếu khám" />}
    >
      {notice ? <Notice text={notice} /> : null}
      {offered && permission.refused ? <BlockedNotice /> : null}
      {offered && !permission.refused ? (
        <List inset={insetAfter(22)}>
          <ListRow
            title="Nhắc tôi trước giờ khám"
            detail="Trước 1 ngày và trước 2 giờ"
            leading={<Icon name="bell" color={colors.ink} size={22} />}
            trailing={<Icon name="next" color={colors.muted} />}
            onPress={remind}
          />
        </List>
      ) : null}
      {failed ? <LoadError message="Không cập nhật được phiếu khám." onRetry={reload} /> : null}
      {!visits && !failed ? (
        <>
          <Skeleton label="Đang tải phiếu khám" height={96} />
          <Skeleton height={300} />
          <SkeletonList rows={2} avatar />
        </>
      ) : null}
      {visits && !visit ? <EmptyState title="Không tìm thấy phiếu khám" detail="Phiếu không còn, hoặc hồ sơ này không còn được chia sẻ với bạn." /> : null}
      {visit ? (
        <View style={styles.head}>
          <View
            accessible
            accessibilityRole="header"
            accessibilityLabel={`${date}, ${formatTime(visit.slotStartTime)}${upcoming ? `, dự kiến đến ${formatTime(visit.slotEndTime)}` : ''}`}
            style={styles.when}
          >
            <Text style={styles.date}>{date}</Text>
            <Text maxFontSizeMultiplier={1.3} style={styles.time}>
              {formatTime(visit.slotStartTime)}
            </Text>
            {upcoming ? <Text style={styles.until}>Dự kiến đến {formatTime(visit.slotEndTime)}</Text> : null}
          </View>
          <View>
            <StatusPill status={visit.status} />
          </View>
        </View>
      ) : null}
      {called || queueShown ? (
        <Card dark>
          <View accessible accessibilityLiveRegion={called ? 'assertive' : 'polite'} style={styles.live}>
            {called ? (
              <>
                <Text maxFontSizeMultiplier={1.3} style={styles.calledTitle}>
                  Đến lượt khám
                </Text>
                <Text style={styles.calledText}>{room ? `Mời vào phòng ${room}` : 'Mời vào gặp bác sĩ'}</Text>
              </>
            ) : (
              <>
                <Text style={styles.onDeep}>Số thứ tự</Text>
                <Text maxFontSizeMultiplier={1.3} style={styles.number}>
                  {visit?.queueNumber}
                </Text>
                <Text style={styles.onDeep}>Số chờ của bác sĩ này hôm nay.</Text>
              </>
            )}
          </View>
        </Card>
      ) : null}
      {visit?.status === 'CONFIRMED' ? (
        <Card style={styles.pass}>
          <View accessible accessibilityRole="image" accessibilityLabel="Mã QR của phiếu khám" style={styles.qr}>
            <QRCode value={visit.bookingCode} size={208} ecl="M" quietZone={16} color="#000000" backgroundColor="#FFFFFF" />
          </View>
          <Text accessibilityLabel={spell(visit.bookingCode)} maxFontSizeMultiplier={1.3} style={styles.code}>
            {visit.bookingCode}
          </Text>
          <Text style={styles.hint}>Đưa mã này cho lễ tân khi đến khám.</Text>
        </Card>
      ) : null}
      {visit ? (
        <List inset={insetAfter(44)}>
          <ListRow key="patient" title={patient?.fullName ?? ''} detail="Người khám" leading={<Avatar name={patient?.fullName ?? ''} tone={toneOf(visit.profileId)} />} />
          <ListRow
            key="doctor"
            title={doctorLabel(visit.doctorFullName)}
            detail={[visit.specialtyName, room && `Phòng ${room}`].filter(Boolean).join(' · ') || 'Bác sĩ'}
            leading={<Avatar name={visit.doctorFullName ?? NO_DOCTOR} />}
          />
        </List>
      ) : null}
      {facts.length ? <List>{facts}</List> : null}
      {visit?.status === 'CONFIRMED' && patient?.isOwner ? (
        <View style={styles.cancel}>
          <TextButton danger label="Hủy lịch khám" onPress={() => setCancelling(true)} />
          <Text style={styles.hint}>Hủy được khi còn hơn 2 giờ tới giờ hẹn.</Text>
        </View>
      ) : null}
      {visit?.status === 'COMPLETED' ? (
        <PrimaryButton icon="note" label="Xem kết quả khám" onPress={() => navigate('VisitResult', { appointmentId: visit.id })} />
      ) : null}
      {visit && !upcoming && patient?.isOwner && doctor?.isActive ? (
        visit.status === 'COMPLETED' ? (
          <SecondaryButton icon="calendar" label="Đặt lại với bác sĩ này" onPress={bookAgain} />
        ) : (
          <PrimaryButton icon="calendar" label="Đặt lại với bác sĩ này" onPress={bookAgain} />
        )
      ) : null}
      {visit && cancelling ? <CancelSheet visit={visit} patient={patient?.fullName ?? ''} onClose={() => setCancelling(false)} onChanged={reload} onCancelled={cancelled} /> : null}
    </Screen>
  );
}

const spell = (code: string) => `Mã phiếu ${code.split('').join(' ')}`;

function Note({ label, text }: { label: string; text: string }) {
  const styles = useStyles();
  return (
    <View accessible style={styles.note}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.body}>{text}</Text>
    </View>
  );
}

const useStyles = themed((colors) => ({
  head: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  when: { flexGrow: 1 },
  date: { ...text.body, fontFamily: fonts.bold, color: colors.ink },
  time: { ...text.number, color: colors.ink },
  until: { ...text.caption, color: colors.muted },
  live: { gap: space.xs },
  calledTitle: { ...text.title, color: colors.mint },
  calledText: { ...text.body, fontFamily: fonts.bold, color: colors.onDeep },
  onDeep: { ...text.caption, color: colors.onDeepMuted },
  number: { ...text.number, color: colors.mint },
  pass: { alignItems: 'center' },
  qr: { borderRadius: radius.field, overflow: 'hidden' },
  code: { ...text.title, color: colors.ink },
  hint: { ...text.caption, color: colors.muted, textAlign: 'center' },
  note: { gap: space.xs, paddingHorizontal: space.lg, paddingVertical: space.md },
  label: { ...text.caption, color: colors.muted },
  body: { ...text.body, color: colors.ink },
  cancel: { gap: space.xs },
}));
