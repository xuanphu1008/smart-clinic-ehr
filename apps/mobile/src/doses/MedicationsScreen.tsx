import { type RouteProp, useRoute } from '@react-navigation/native';
import {
  adherenceSummary,
  confirmDoses,
  DAY_OF_WEEK_LABELS,
  type Dose,
  type DoseAnswer,
  doseSummary,
  errorMessage,
  fetchAdherence,
  fetchMedicationDay,
  todayInVietnam,
} from '@smart-clinic/shared';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Text, View } from 'react-native';

import { SheetLayout } from '../auth/SheetLayout';
import { formatDate, relativeDay, weekdayOf } from '../lib/format';
import { supabase } from '../lib/supabase';
import { useLoad } from '../lib/useLoad';
import type { RootParams } from '../nav/Tabs';
import { useProfiles } from '../profiles/ProfilesProvider';
import { usePreferences } from '../settings/PreferencesProvider';
import { vietnamClock } from '../settings/reminders';
import { BlockedNotice, useReminderPermission } from '../settings/reminderPermission';
import { fonts, space, text } from '../theme';
import { themed, useColors } from '../themed';
import { BackButton, PrimaryButton, RoundButton, SecondaryButton } from '../ui/buttons';
import { Card, Screen, Section } from '../ui/Card';
import { EmptyState, LoadError } from '../ui/EmptyState';
import { Icon } from '../ui/Icon';
import { List, ListRow } from '../ui/List';
import { Notice } from '../ui/Notice';
import { SheetModal, useShake } from '../ui/SheetModal';
import { SkeletonList } from '../ui/Skeleton';
import { Pill, type PillTone } from '../ui/StatusPill';
import { SwitchRow } from '../ui/SwitchRow';
import type { Outcome } from './answerQueue';
import { type DoseGroup, groupByTime, shiftDate } from './day';
import { useDoses } from './DosesProvider';
import { pendingAnswers } from './pendingAnswers';

const STATUS: Record<Dose['status'], { label: string; tone: PillTone }> = {
  PENDING: { label: 'Chưa xác nhận', tone: 'plain' },
  TAKEN: { label: 'Đã uống', tone: 'active' },
  SKIPPED: { label: 'Bỏ qua', tone: 'warn' },
  MISSED: { label: 'Không xác nhận', tone: 'warn' },
  CANCELLED: { label: 'Đã hủy', tone: 'plain' },
};

const OUTCOMES: Record<Outcome, string> = {
  saved: 'Đã ghi câu trả lời của bạn.',
  refused: 'Có thuốc không ghi được vì đơn đã đổi, đã trả lời trước đó hoặc đã quá giờ. Xem trạng thái bên dưới.',
  waiting: 'Chưa có mạng. Câu trả lời được giữ trên máy và gửi khi mở lại ứng dụng lúc có mạng.',
};

async function loadDay(profileId: string, date: string) {
  const today = todayInVietnam();
  const [day, adherence] = await Promise.all([
    fetchMedicationDay(supabase, profileId, date),
    fetchAdherence(supabase, profileId, shiftDate(today, -6), today),
  ]);
  return { date, today, day, adherence };
}

export function MedicationsScreen() {
  const styles = useStyles();
  const { profileId, date: openedDate, openedAt } = useRoute<RouteProp<RootParams, 'Medications'>>().params;
  const { user, profiles } = useProfiles();
  const { reload: reloadSlots } = useDoses();
  const [picked, setPicked] = useState({ openedAt, date: openedDate ?? todayInVietnam() });
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [asking, setAsking] = useState<DoseGroup | null>(null);
  const profile = profiles?.find(({ id }) => id === profileId);
  const date = picked.openedAt === openedAt ? picked.date : (openedDate ?? todayInVietnam());

  const { data, failed, reload } = useLoad(
    useCallback(async () => {
      const told = await pendingAnswers.flush(user.id);
      if (told) setOutcome(told);
      return { ...(await loadDay(profileId, date)), openedAt };
    }, [user.id, profileId, date, openedAt]),
  );

  useEffect(() => {
    const foreground = AppState.addEventListener('change', (state) => {
      if (state === 'active') void reload();
    });
    return () => foreground.remove();
  }, [reload]);

  const go = (days: number) => {
    setOutcome(null);
    setPicked({ openedAt, date: shiftDate(date, days) });
  };

  async function answer(doses: Dose[], status: DoseAnswer) {
    setOutcome(null);
    try {
      const results = await confirmDoses(supabase, doses.map(({ id }) => id), status);
      setOutcome(results.every((result) => result.status === status) ? 'saved' : 'refused');
    } catch (error) {
      console.warn(error);
      return errorMessage(error);
    }
    await Promise.all([reload(), reloadSlots()]);
  }

  const shown = data?.date === date ? data : null;
  const now = vietnamClock(Date.now());

  return (
    <Screen top={<BackButton label="Lịch uống thuốc" />}>
      {profile ? (
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.name}>
          {profile.fullName}
        </Text>
      ) : null}
      <ReminderSwitch profileId={profileId} shared={!!shown?.day.has_member} />
      <DayPicker date={date} onMove={go} />
      {outcome ? <Notice key={outcome} danger={outcome !== 'saved'} text={OUTCOMES[outcome]} /> : null}
      {failed ? <LoadError message="Không tải được lịch uống thuốc." onRetry={reload} /> : null}
      {!shown && !failed ? <SkeletonList label="Đang tải lịch uống thuốc" /> : null}
      {shown && !shown.day.doses.length ? <EmptyState title="Không có thuốc nào trong ngày này" detail="Lịch uống hiện ở đây sau khi bác sĩ ký đơn." /> : null}
      {shown ? groupByTime(shown.day.doses).map((group) => <TimeCard key={group.time} group={group} due={date < now.date || group.time <= now.time} onAnswer={setAsking} />) : null}
      {shown ? (
        <Section title="7 ngày qua">
          <List>
            <ListRow title={adherenceSummary(shown.adherence)} />
          </List>
        </Section>
      ) : null}
      {asking ? <AnswerSheet group={asking} answer={answer} onClose={() => setAsking(null)} /> : null}
    </Screen>
  );
}

function ReminderSwitch({ profileId, shared }: { profileId: string; shared: boolean }) {
  const { preferences, update } = usePreferences();
  const permission = useReminderPermission();
  const { failed, reload } = useDoses();
  const on = preferences.remindDoses.includes(profileId);

  async function toggle(next: boolean) {
    if (!next) permission.forget();
    else if (!(await permission.ask())) return;
    const others = preferences.remindDoses.filter((id) => id !== profileId);
    update({ remindDoses: next ? [...others, profileId] : others });
  }

  return (
    <>
      {permission.refused || (on && !permission.allowed) ? <BlockedNotice /> : null}
      <List>
        <SwitchRow
          title="Nhắc trên máy này"
          detail={
            shared
              ? 'Hồ sơ này có nhiều người cùng xem. Chỉ nên bật trên một máy để khỏi nhắc trùng.'
              : 'Thông báo đúng giờ uống, không hiện tên thuốc.'
          }
          icon="bell"
          value={on}
          onChange={toggle}
        />
      </List>
      {on && failed ? <LoadError message="Chưa lấy được giờ uống mới nhất, nên lời nhắc trên máy có thể thiếu." onRetry={reload} /> : null}
      {on && permission.allowed && !permission.exact ? (
        <EmptyState title="Máy có thể nhắc trễ tới 1 giờ" detail="Bật “Chuông báo và lời nhắc” cho ứng dụng để thông báo hiện đúng giờ uống.">
          <SecondaryButton icon="clock" label="Cho phép nhắc đúng giờ" onPress={permission.askExact} />
        </EmptyState>
      ) : null}
    </>
  );
}

function DayPicker({ date, onMove }: { date: string; onMove: (days: number) => void }) {
  const styles = useStyles();
  const today = todayInVietnam();
  const day = relativeDay(date, today) || DAY_OF_WEEK_LABELS[weekdayOf(date)];
  return (
    <View style={styles.picker}>
      <RoundButton icon="back" label="Ngày trước" onPress={() => onMove(-1)} />
      <Text accessibilityLiveRegion="polite" style={styles.day}>
        {day}, {formatDate(date)}
      </Text>
      <RoundButton icon="next" label="Ngày sau" onPress={() => onMove(1)} />
    </View>
  );
}

const countLabel = (doses: Dose[]) => (doses.length === 1 ? doses[0].drug_name : `${doses.length} thuốc`);

function TimeCard({ group, due, onAnswer }: { group: DoseGroup; due: boolean; onAnswer: (group: DoseGroup) => void }) {
  const Answer = due ? PrimaryButton : SecondaryButton;
  const colors = useColors();
  const styles = useStyles();
  const open = group.doses.filter(({ can_take }) => can_take);

  return (
    <Card>
      <Text accessibilityRole="header" style={styles.time}>
        {group.time}
      </Text>
      {group.doses.map((dose) => {
        const status = STATUS[dose.status];
        const single = open.length > 1 && dose.can_take;
        return (
          <View key={dose.id} style={styles.dose}>
            <View accessible style={styles.doseText}>
              <Text style={styles.drug}>{dose.drug_name}</Text>
              <Text style={styles.caption}>{[doseSummary(dose), dose.notes].filter(Boolean).join(' · ')}</Text>
              {dose.status === 'PENDING' ? null : (
                <View style={styles.status}>
                  <Pill label={status.label} tone={status.tone} />
                </View>
              )}
            </View>
            {single ? <RoundButton icon="next" label={`Ghi lại riêng ${dose.drug_name}`} onPress={() => onAnswer({ ...group, doses: [dose] })} /> : null}
            {dose.status === 'TAKEN' ? <Icon name="check" color={colors.onSoft} /> : null}
          </View>
        );
      })}
      {open.length ? (
        <Answer
          label={open.length > 1 ? `Ghi lại cả ${open.length} thuốc` : 'Ghi lại lần uống'}
          onPress={() => onAnswer({ ...group, doses: open })}
        />
      ) : null}
    </Card>
  );
}

type AnswerSheetProps = { group: DoseGroup; answer: (doses: Dose[], status: DoseAnswer) => Promise<string | undefined>; onClose: () => void };

function AnswerSheet({ group: { time, doses }, answer, onClose }: AnswerSheetProps) {
  const [sending, setSending] = useState<DoseAnswer | null>(null);
  const [message, setMessage] = useState('');
  const { shakes, fail } = useShake();
  const skippable = doses.every(({ can_skip }) => can_skip);

  async function submit(status: DoseAnswer) {
    if (sending) return;
    setSending(status);
    setMessage('');
    const error = await answer(doses, status);
    if (!error) return onClose();
    setMessage(error);
    setSending(null);
    fail(error);
  }

  const close = () => {
    if (!sending) onClose();
  };

  return (
    <SheetModal shakes={shakes} onClose={close}>
      <SheetLayout
        title={`${countLabel(doses)} lúc ${time}`}
        subtitle={
          skippable
            ? 'Ghi rồi thì không đổi lại được.'
            : 'Đã quá giờ uống. Nếu đã uống đúng giờ mà quên bấm, bạn vẫn ghi lại được. Chưa uống thì hỏi bác sĩ hoặc dược sĩ trước khi uống bù.'
        }
        message={message}
        onClose={close}
        footer={
          <>
            <PrimaryButton label={sending === 'TAKEN' ? 'Đang ghi…' : 'Đã uống'} disabled={!!sending} onPress={() => submit('TAKEN')} />
            {skippable ? <SecondaryButton label={sending === 'SKIPPED' ? 'Đang ghi…' : 'Bỏ qua lần này'} disabled={!!sending} onPress={() => submit('SKIPPED')} /> : null}
          </>
        }
      >
        {doses.length > 1 ? (
          <List>
            {doses.map((dose) => (
              <ListRow key={dose.id} title={dose.drug_name} detail={doseSummary(dose)} />
            ))}
          </List>
        ) : null}
      </SheetLayout>
    </SheetModal>
  );
}

const useStyles = themed((colors) => ({
  name: { ...text.title, color: colors.ink },
  picker: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  day: { ...text.body, flex: 1, fontFamily: fonts.bold, color: colors.ink, textAlign: 'center' },
  time: { ...text.heading, color: colors.ink },
  dose: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  doseText: { flex: 1, gap: space.xs },
  drug: { ...text.body, fontFamily: fonts.medium, color: colors.ink },
  caption: { ...text.caption, color: colors.muted },
  status: { marginTop: space.xs },
}));
