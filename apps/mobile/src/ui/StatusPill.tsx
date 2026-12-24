import { APPOINTMENT_STATUS_LABELS, type Appointment } from '@smart-clinic/shared';
import { StyleSheet, Text } from 'react-native';

import { type Colors, fonts, radius, space, text } from '../theme';
import { useColors } from '../themed';

type Status = Appointment['status'];

const tonesOf = (colors: Colors) => ({
  active: { backgroundColor: colors.soft, color: colors.onSoft },
  now: { backgroundColor: colors.primary, color: colors.onPrimary },
  warn: { backgroundColor: colors.warnSoft, color: colors.warn },
  danger: { backgroundColor: colors.danger, color: colors.onDanger },
  plain: { backgroundColor: colors.line, color: colors.ink },
});

export type PillTone = keyof ReturnType<typeof tonesOf>;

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
  return <Text style={[styles.pill, tonesOf(useColors())[tone]]}>{label}</Text>;
}

export function StatusPill({ status }: { status: Status }) {
  return <Pill label={APPOINTMENT_STATUS_LABELS[status]} tone={STATUS_TONES[status]} />;
}

const styles = StyleSheet.create({
  pill: { alignSelf: 'flex-start', paddingHorizontal: space.md, paddingVertical: space.xs, borderRadius: radius.pill, overflow: 'hidden', ...text.caption, fontFamily: fonts.bold },
});
