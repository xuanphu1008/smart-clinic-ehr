import { type RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import {
  bookAppointment,
  bookingSchema,
  DAY_OF_WEEK_LABELS,
  type DaySlots,
  errorMessage,
  fetchAppointmentIdByBookingCode,
  fetchAvailableSlots,
  type ProfileSummary,
} from '@smart-clinic/shared';
import * as Haptics from 'expo-haptics';
import { useCallback, useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Keyboard, KeyboardAvoidingView, ScrollView, type ScrollViewInstance, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBack } from '../auth/useBack';
import { formatDate, formatMoney, formatTime, givenName, weekdayOf } from '../lib/format';
import { supabase } from '../lib/supabase';
import { useLoad } from '../lib/useLoad';
import type { AppNavigation, RootParams } from '../nav/Tabs';
import { useProfiles } from '../profiles/ProfilesProvider';
import { ProfilePills } from '../profiles/ProfileSwitcher';
import { dock, fonts, radius, space } from '../theme';
import { themed, useColors } from '../themed';
import { BackButton, PrimaryButton } from '../ui/buttons';
import { Card, Screen, Section } from '../ui/Card';
import { EmptyState, LoadError } from '../ui/EmptyState';
import { Field } from '../ui/Field';
import { PressScale } from '../ui/PressScale';
import { useAtEnd } from '../ui/useAtEnd';
import { groupSlots } from './slots';

const NOTE_MAX = 500;
const SUMMARY_IN_VIEW = dock.height + dock.gap + space.edge;
const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

export function SlotScreen() {
  const colors = useColors();
  const styles = useStyles();
  const { doctor, again } = useRoute<RouteProp<RootParams, 'Slots'>>().params;
  const { navigate, popToTop } = useNavigation<AppNavigation>();
  const { profiles, selected, failed: profilesFailed, reload: reloadProfiles, select } = useProfiles();
  const slots = useLoad(useCallback(() => fetchAvailableSlots(supabase, doctor.id), [doctor.id]));

  const [profileId, setProfileId] = useState(selected?.isOwner ? selected.id : '');
  const [date, setDate] = useState('');
  const [start, setStart] = useState('');
  const [note, setNote] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const locked = useRef(false);
  const page = useRef<ScrollViewInstance>(null);
  const reduced = useReducedMotion();
  const { atEnd, track } = useAtEnd(SUMMARY_IN_VIEW);
  useBack(sending, () => {});

  const own = profiles?.filter(({ isOwner }) => isOwner);
  const patient = own?.find(({ id }) => id === profileId);
  const day = slots.data?.find((entry) => entry.date === date) ?? slots.data?.[0];
  const slot = day?.slots.find((entry) => entry.start === start && entry.remaining > 0);

  const choose = (set: (value: string) => void) => (value: string) => {
    set(value);
    setMessage('');
  };

  function fail(text: string) {
    setMessage(text);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    AccessibilityInfo.announceForAccessibility(text);
  }

  function review() {
    Keyboard.dismiss();
    page.current?.scrollToEnd({ animated: !reduced });
  }

  async function submit() {
    if (locked.current || !day || !slot) return;
    const input = bookingSchema.safeParse({ profileId, symptomsNote: note });
    if (!input.success) return fail(input.error.issues[0].message);

    locked.current = true;
    setSending(true);
    setMessage('');
    let bookingCode: string;
    try {
      bookingCode = await bookAppointment(supabase, { ...input.data, doctorId: doctor.id, date: day.date, slotStart: slot.start });
    } catch (error) {
      console.warn(error);
      fail(errorMessage(error));
      void slots.reload();
      locked.current = false;
      setSending(false);
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    select(profileId);
    const [appointmentId] = await Promise.all([fetchAppointmentIdByBookingCode(supabase, bookingCode).catch(() => null), reloadProfiles()]);
    popToTop();
    if (appointmentId) navigate('Ticket', { appointmentId, notice: `Đã đặt lịch khám cho ${givenName(patient?.fullName ?? '')}.` });
    else navigate('Main', { screen: 'Visits' });
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.page}>
      <Screen
        top={<BackButton disabled={sending} />}
        title="Chọn giờ khám"
        caption={again ? `Đặt lại với ${doctor.fullName}` : `Bước 3 trên 3 · ${doctor.fullName}`}
        scroll={{ ref: page, ...track }}
        footer={day && slot && !atEnd && !sending ? <ChosenBar day={day} slot={slot} patient={patient} onNext={review} /> : null}
      >
        {slots.failed ? <LoadError message="Không tải được khung giờ mới nhất." onRetry={slots.reload} /> : null}
        {!profiles && profilesFailed ? <LoadError message="Không tải được hồ sơ gia đình." onRetry={reloadProfiles} /> : null}
        {!slots.data && !slots.failed ? <ActivityIndicator accessibilityLabel="Đang tải khung giờ" color={colors.ink} style={styles.loading} /> : null}
        {slots.data?.length === 0 ? <EmptyState title="Chưa có khung giờ trống trong 30 ngày tới" detail="Bạn có thể quay lại chọn bác sĩ khác." /> : null}
        {slots.data && day && own ? (
          <>
            <Section title="Khám cho ai?">
              {own.length ? (
                <ProfilePills profiles={own} selectedId={profileId} disabled={sending} onSelect={choose(setProfileId)} describe={(name) => `Đặt khám cho ${name}`} />
              ) : (
                <EmptyState title="Chỉ chủ hồ sơ mới đặt được lịch" detail="Vui lòng thêm hồ sơ trên trang web trước." />
              )}
            </Section>
            <Section title="Ngày khám">
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.row}>
                {slots.data.map((entry) => (
                  <DayTile key={entry.date} date={entry.date} active={entry === day} disabled={sending} onPress={() => choose(setDate)(entry.date)} />
                ))}
              </ScrollView>
            </Section>
            {groupSlots(day.slots).map((part) => (
              <Section key={part.title} title={part.title}>
                <View style={styles.slots}>
                  {part.slots.map((entry) => (
                    <SlotPill key={entry.start} slot={entry} active={entry === slot} disabled={sending} onPress={() => choose(setStart)(entry.start)} />
                  ))}
                </View>
              </Section>
            ))}
            <Section title="Ghi chú cho bác sĩ">
              <Field
                label="Triệu chứng (không bắt buộc)"
                icon="note"
                placeholder="Ví dụ: ho khan ba ngày, sốt nhẹ"
                value={note}
                onChangeText={setNote}
                editable={!sending}
                maxLength={NOTE_MAX}
                multiline
              />
              <Text style={styles.count}>
                {note.length}/{NOTE_MAX}
              </Text>
            </Section>
            {message ? (
              <Text accessibilityLiveRegion="assertive" style={styles.message}>
                {message}
              </Text>
            ) : null}
            {slot ? (
              <Summary day={day} slot={slot} patient={patient} doctor={doctor.fullName} fee={doctor.consultationFee} sending={sending} onSubmit={submit} />
            ) : (
              <Text style={styles.hint}>Chọn một khung giờ để xem lại và xác nhận.</Text>
            )}
          </>
        ) : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}

function DayTile({ date, active, disabled, onPress }: { date: string; active: boolean; disabled: boolean; onPress: () => void }) {
  const styles = useStyles();
  return (
    <PressScale
      accessibilityLabel={`${DAY_OF_WEEK_LABELS[weekdayOf(date)]}, ${formatDate(date)}`}
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.day, active && styles.active]}
    >
      <Text maxFontSizeMultiplier={1.2} style={[styles.weekday, active && styles.onActive]}>
        {WEEKDAYS[weekdayOf(date)]}
      </Text>
      <Text maxFontSizeMultiplier={1.1} style={[styles.dayNumber, active && styles.activeNumber]}>
        {date.slice(8)}
      </Text>
      <Text maxFontSizeMultiplier={1.2} style={[styles.weekday, active && styles.onActive]}>
        Th {Number(date.slice(5, 7))}
      </Text>
    </PressScale>
  );
}

function SlotPill({ slot, active, disabled, onPress }: { slot: DaySlots['slots'][number]; active: boolean; disabled: boolean; onPress: () => void }) {
  const styles = useStyles();
  const full = slot.remaining <= 0;
  const time = formatTime(slot.start);
  return (
    <View style={styles.slotCell}>
      <PressScale
        accessibilityLabel={full ? `${time}, hết chỗ` : time}
        accessibilityState={{ selected: active, disabled: full || disabled }}
        disabled={full || disabled}
        onPress={onPress}
        style={[styles.slot, active && styles.active, full && styles.full]}
      >
        <Text maxFontSizeMultiplier={1.3} style={[styles.time, active && styles.activeTime, full && styles.fullTime]}>
          {time}
        </Text>
      </PressScale>
    </View>
  );
}

function ChosenBar({ day, slot, patient, onNext }: { day: DaySlots; slot: DaySlots['slots'][number]; patient?: ProfileSummary; onNext: () => void }) {
  const styles = useStyles();
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: bottom + 12 }]}>
      <View accessible accessibilityLiveRegion="polite" style={styles.chosen}>
        <Text maxFontSizeMultiplier={1.3} style={styles.chosenTime}>
          {formatTime(slot.start)} · {WEEKDAYS[weekdayOf(day.date)]} {day.date.slice(8)}/{day.date.slice(5, 7)}
        </Text>
        <Text maxFontSizeMultiplier={1.3} style={styles.chosenFor}>
          {patient ? `Khám cho ${givenName(patient.fullName)}` : 'Chưa chọn người khám'}
        </Text>
      </View>
      <PrimaryButton label="Tiếp tục" onPress={onNext} />
    </View>
  );
}

type SummaryProps = {
  day: DaySlots;
  slot: DaySlots['slots'][number];
  patient?: ProfileSummary;
  doctor: string;
  fee: number;
  sending: boolean;
  onSubmit: () => void;
};

function Summary({ day, slot, patient, doctor, fee, sending, onSubmit }: SummaryProps) {
  const styles = useStyles();
  return (
    <Card dark style={styles.summary}>
      <View accessible>
        <Text style={styles.onDark}>
          {DAY_OF_WEEK_LABELS[weekdayOf(day.date)]}, {formatDate(day.date)}
        </Text>
        <Text maxFontSizeMultiplier={1.1} style={styles.bigTime}>
          {formatTime(slot.start)}
        </Text>
      </View>
      <View style={styles.lines}>
        <Line label="Người khám" value={patient?.fullName ?? 'Chưa chọn'} />
        <Line label="Bác sĩ" value={doctor} />
        <Line label="Phí khám" value={formatMoney(fee)} />
      </View>
      <PrimaryButton
        label={sending ? 'Đang đặt lịch…' : patient ? `Đặt lịch cho ${givenName(patient.fullName)}` : 'Đặt lịch'}
        disabled={sending}
        onPress={onSubmit}
      />
    </Card>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  const styles = useStyles();
  return (
    <View accessible style={styles.line}>
      <Text style={styles.onDark}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const useStyles = themed((colors) => ({
  page: { flex: 1, backgroundColor: colors.page },
  loading: { height: 240 },
  bleed: { marginHorizontal: -space.edge },
  row: { gap: 8, paddingHorizontal: space.edge },
  day: { width: 76, alignItems: 'center', paddingVertical: 14, borderRadius: radius.card, backgroundColor: colors.card },
  active: { backgroundColor: colors.chosen },
  weekday: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, color: colors.muted },
  onActive: { color: colors.onChosen },
  dayNumber: { fontFamily: fonts.light, fontSize: 40, lineHeight: 50, letterSpacing: -2, color: colors.ink },
  activeNumber: { color: colors.chosenAccent },
  slots: { flexDirection: 'row', flexWrap: 'wrap', margin: -4 },
  slotCell: { width: '25%', padding: 4 },
  slot: { minHeight: 52, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill, backgroundColor: colors.card },
  full: { backgroundColor: 'transparent' },
  time: { fontFamily: fonts.medium, fontSize: 17, lineHeight: 24, color: colors.ink },
  activeTime: { fontFamily: fonts.bold, color: colors.onChosen },
  fullTime: { color: colors.muted, textDecorationLine: 'line-through' },
  count: { alignSelf: 'flex-end', marginTop: -4, fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
  hint: { marginTop: 8, fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.muted, textAlign: 'center' },
  message: { padding: 16, borderRadius: radius.field, backgroundColor: colors.dangerSoft, fontFamily: fonts.medium, fontSize: 16, lineHeight: 24, color: colors.danger },
  bar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: space.edge,
    paddingTop: 12,
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
    backgroundColor: colors.raised,
    boxShadow: '0px -8px 28px rgba(20,28,27,0.14)',
  },
  chosen: { flexGrow: 1 },
  chosenTime: { fontFamily: fonts.medium, fontSize: 20, lineHeight: 28, letterSpacing: -0.4, color: colors.ink },
  chosenFor: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.muted },
  summary: { gap: 20, marginTop: 12, borderRadius: 36 },
  onDark: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.onDeepMuted },
  bigTime: { marginLeft: -4, fontFamily: fonts.light, fontSize: 84, lineHeight: 98, letterSpacing: -5, color: colors.mint },
  lines: { gap: 8 },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: 16 },
  value: { flexShrink: 1, fontFamily: fonts.medium, fontSize: 16, lineHeight: 24, color: colors.onDeep, textAlign: 'right' },
}));
