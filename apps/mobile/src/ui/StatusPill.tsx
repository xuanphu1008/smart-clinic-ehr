import { APPOINTMENT_STATUS_LABELS, type Appointment } from '@smart-clinic/shared';
import { StyleSheet, Text } from 'react-native';

import { colors, fonts, radius } from '../theme';

type Status = Appointment['status'];

const TONES = {
  active: { backgroundColor: colors.mint, color: colors.ink },
  now: { backgroundColor: colors.ink, color: colors.mint },
  warn: { backgroundColor: colors.warnSoft, color: colors.warn },
  danger: { backgroundColor: colors.danger, color: colors.card },
  plain: { backgroundColor: colors.page, color: colors.ink },
};

export type PillTone = keyof typeof TONES;

const STATUS_TONES: Record<Status, PillTone> = {
  PENDING: 'warn',
  CONFIRMED: 'active',
  CHECKED_IN: 'active',
  IN_CONSULTATION: 'now',
  TESTING: 'warn',
  COMPLETED: 'plain',
  CANCELLED: 'plain',
  NO_SHOW: 'warn',
};

export function Pill({ label, tone = 'plain' }: { label: string; tone?: PillTone }) {
  return <Text style={[styles.pill, TONES[tone]]}>{label}</Text>;
}

export function StatusPill({ status }: { status: Status }) {
  return <Pill label={APPOINTMENT_STATUS_LABELS[status]} tone={STATUS_TONES[status]} />;
}

const styles = StyleSheet.create({
  pill: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 4, borderRadius: radius.pill, overflow: 'hidden', fontFamily: fonts.bold, fontSize: 14 },
});
