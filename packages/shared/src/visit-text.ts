import type { Encounter, LabOrder, PatientSummary } from './encounters';
import { bodyMassIndex } from './encounters';
import { formatDecimal } from './health';
import { MEAL_RELATION_LABELS } from './labels';
import type { Prescription } from './prescriptions';

type VitalSigns = Encounter['record']['vital_signs'];
type Medication = Omit<PatientSummary['current_medications'][number], 'doctor_name'> & { doctor_name?: string | null };

export const VITAL_SIGN_LABELS: Record<keyof VitalSigns, string> = {
  pulse: 'Mạch (lần/phút)',
  systolic: 'Huyết áp tâm thu (mmHg)',
  diastolic: 'Huyết áp tâm trương (mmHg)',
  temperature: 'Nhiệt độ (°C)',
  respiratory_rate: 'Nhịp thở (lần/phút)',
  spo2: 'SpO2 (%)',
  weight_kg: 'Cân nặng (kg)',
  height_cm: 'Chiều cao (cm)',
};

export function vitalSignRows(vitals: VitalSigns): { label: string; value: string }[] {
  const rows = (Object.keys(VITAL_SIGN_LABELS) as (keyof VitalSigns)[]).flatMap((key) => {
    const value = vitals[key];
    return value === undefined ? [] : [{ label: VITAL_SIGN_LABELS[key], value: formatDecimal(value) }];
  });
  if (vitals.weight_kg !== undefined && vitals.height_cm !== undefined) {
    rows.push({ label: 'BMI', value: formatDecimal(bodyMassIndex(vitals.weight_kg, vitals.height_cm)) });
  }
  return rows;
}

export function doseInstruction(item: Prescription['items'][number]): string {
  return `Mỗi lần ${formatDecimal(item.dose_quantity)} ${item.dose_unit}, lúc ${item.time_slots.join(', ')} · ${
    MEAL_RELATION_LABELS[item.meal_relation]
  } · ${item.duration_days} ngày`;
}

export function medicationSummary(item: Medication): string {
  return [
    item.dose_quantity === null
      ? item.dosage_per_time
      : `${formatDecimal(item.dose_quantity)} ${item.dose_unit ?? ''}`.trim(),
    item.time_slots.join(', '),
    item.end_date && `đến ${item.end_date.split('-').reverse().join('/')}`,
    item.doctor_name,
  ]
    .filter(Boolean)
    .join(' · ');
}

export function metricReference({ ref_low: low, ref_high: high, flag }: LabOrder['metrics'][number]): string | null {
  if (low === null && high === null) return null;
  const range =
    low === null
      ? `≤ ${formatDecimal(high!)}`
      : high === null
        ? `≥ ${formatDecimal(low)}`
        : `${formatDecimal(low)}–${formatDecimal(high)}`;
  return `Tham chiếu ${range}${flag === null ? ' · Không phải số nên chưa so được' : ''}`;
}
