import type { Encounter } from "@smart-clinic/shared";
import type { VitalValues } from "./actions";

type VitalKey = keyof Encounter["record"]["vital_signs"];

export const VITAL_FIELDS: { name: keyof VitalValues; key: VitalKey; label: string; decimal?: boolean }[] = [
  { name: "pulse", key: "pulse", label: "Mạch (lần/phút)" },
  { name: "systolic", key: "systolic", label: "Huyết áp tâm thu (mmHg)" },
  { name: "diastolic", key: "diastolic", label: "Huyết áp tâm trương (mmHg)" },
  { name: "temperature", key: "temperature", label: "Nhiệt độ (°C)", decimal: true },
  { name: "respiratoryRate", key: "respiratory_rate", label: "Nhịp thở (lần/phút)" },
  { name: "spo2", key: "spo2", label: "SpO2 (%)" },
  { name: "weightKg", key: "weight_kg", label: "Cân nặng (kg)", decimal: true },
  { name: "heightCm", key: "height_cm", label: "Chiều cao (cm)", decimal: true },
];
