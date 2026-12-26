import { type Encounter, VITAL_SIGN_LABELS } from "@smart-clinic/shared";

export type VitalName =
  | "pulse"
  | "systolic"
  | "diastolic"
  | "temperature"
  | "respiratoryRate"
  | "spo2"
  | "weightKg"
  | "heightCm";
type VitalKey = keyof Encounter["record"]["vital_signs"];

export const VITAL_FIELDS: { name: VitalName; key: VitalKey; label: string; decimal?: boolean }[] = [
  { name: "pulse", key: "pulse", label: VITAL_SIGN_LABELS.pulse },
  { name: "systolic", key: "systolic", label: VITAL_SIGN_LABELS.systolic },
  { name: "diastolic", key: "diastolic", label: VITAL_SIGN_LABELS.diastolic },
  { name: "temperature", key: "temperature", label: VITAL_SIGN_LABELS.temperature, decimal: true },
  { name: "respiratoryRate", key: "respiratory_rate", label: VITAL_SIGN_LABELS.respiratory_rate },
  { name: "spo2", key: "spo2", label: VITAL_SIGN_LABELS.spo2 },
  { name: "weightKg", key: "weight_kg", label: VITAL_SIGN_LABELS.weight_kg, decimal: true },
  { name: "heightCm", key: "height_cm", label: VITAL_SIGN_LABELS.height_cm, decimal: true },
];
