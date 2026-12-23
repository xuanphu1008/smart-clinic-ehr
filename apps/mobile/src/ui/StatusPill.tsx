import { APPOINTMENT_STATUS_LABELS, type Appointment } from '@smart-clinic/shared';
import { StyleSheet, Text } from 'react-native';

import { colors, fonts, radius } from '../theme';

type Status = Appointment['status'];

const active = { backgroundColor: colors.mint, color: colors.ink };
const waiting = { backgroundColor: colors.warnSoft, color: colors.warn };
const closed = { backgroundColor: colors.page, color: colors.ink };

const TONES: Record<Status, typeof active> = {
  PENDING: waiting,
  CONFIRMED: active,
  CHECKED_IN: active,
  IN_CONSULTATION: active,
  TESTING: waiting,
  COMPLETED: closed,
  CANCELLED: closed,
  NO_SHOW: waiting,
};

export function StatusPill({ status }: { status: Status }) {
  return <Text style={[styles.pill, TONES[status]]}>{APPOINTMENT_STATUS_LABELS[status]}</Text>;
}

const styles = StyleSheet.create({
  pill: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 4, borderRadius: radius.pill, overflow: 'hidden', fontFamily: fonts.bold, fontSize: 14 },
});
