import {
  BLOOD_TYPE_LABELS,
  formatDecimal,
  type PatientSummary,
  sameName,
  SEVERITY_LABELS,
} from "@smart-clinic/shared";
import { TriangleAlertIcon } from "lucide-react";
import { Row } from "@/components/detail-row";
import { RemovalHeading } from "@/components/focus-on-removal";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate } from "@/lib/format";
import { AddAllergy, AddCondition, DeleteEntryButton } from "./entry-forms";

type Health = PatientSummary["health"];
type AllergyEntry = Health["allergies"][number];

export const healthKeyOf = ({ allergies, conditions }: Health) =>
  [...allergies, ...conditions].map(({ id }) => id).join(",");

const UNDECLARED = "Chưa khai báo";
const SEVERITY_ORDER = ["SEVERE", "MODERATE", null, "MILD"];
const SEVERITY_TONES = { SEVERE: "destructive", MODERATE: "warning", MILD: "neutral" } as const;

export function Panel({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Card role="region" aria-label={title} className={className}>
      <CardContent className="flex flex-col gap-4">{children}</CardContent>
    </Card>
  );
}

function AllergyItem({
  allergy,
  appointmentId,
  editable,
}: {
  allergy: AllergyEntry;
  appointmentId: string;
  editable: boolean;
}) {
  const { ingredient_name: ingredient, allergen_text: name, severity } = allergy;

  return (
    <li className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xl font-semibold [overflow-wrap:anywhere]">{name}</span>
          <Badge variant={severity ? SEVERITY_TONES[severity] : "neutral"}>
            {severity ? SEVERITY_LABELS[severity] : "Chưa rõ mức độ"}
          </Badge>
        </div>
        {allergy.reaction && <span className="[overflow-wrap:anywhere]">Phản ứng: {allergy.reaction}</span>}
        <span className="text-sm text-muted-foreground [overflow-wrap:anywhere]">
          {allergy.source === "DOCTOR" ? "Bác sĩ ghi" : "Người bệnh tự khai"}
          {ingredient === null && " · Chưa đối chiếu được với thuốc"}
          {ingredient !== null && !sameName(ingredient, name) && ` · Hoạt chất: ${ingredient}`}
        </span>
      </div>
      {editable && allergy.can_delete && (
        <DeleteEntryButton appointmentId={appointmentId} kind="ALLERGY" entryId={allergy.id} name={name} />
      )}
    </li>
  );
}

export function AllergyPanel({
  allergies,
  appointmentId,
  ingredients,
}: {
  allergies: AllergyEntry[];
  appointmentId: string;
  ingredients?: { id: string; name: string }[];
}) {
  const sorted = [...allergies].sort(
    (a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity),
  );
  const any = sorted.length > 0;

  return (
    <Panel title="Dị ứng" className={any ? "border-2 border-destructive" : undefined}>
      <div className={any ? "flex items-center gap-2 text-destructive" : "flex items-center gap-2"}>
        {any && <TriangleAlertIcon className="size-6 shrink-0" aria-hidden />}
        <RemovalHeading ids={sorted.map(({ id }) => id)} className="text-xl font-semibold">
          Dị ứng
        </RemovalHeading>
      </div>
      {any ? (
        <ul className="flex flex-col divide-y">
          {sorted.map((allergy) => (
            <AllergyItem key={allergy.id} allergy={allergy} appointmentId={appointmentId} editable={!!ingredients} />
          ))}
        </ul>
      ) : (
        <p>Chưa khai báo. Không có nghĩa là không dị ứng.</p>
      )}
      {ingredients && <AddAllergy appointmentId={appointmentId} ingredients={ingredients} />}
    </Panel>
  );
}

export function ConditionPanel({
  conditions,
  appointmentId,
  readOnly = false,
}: {
  conditions: Health["conditions"];
  appointmentId: string;
  readOnly?: boolean;
}) {
  return (
    <Panel title="Bệnh nền" className="overflow-visible">
      <RemovalHeading ids={conditions.map(({ id }) => id)} className="text-xl font-semibold">
        Bệnh nền
      </RemovalHeading>
      {conditions.length === 0 ? (
        <p>Chưa khai báo.</p>
      ) : (
        <ul className="flex flex-col divide-y">
          {conditions.map((condition) => (
            <li key={condition.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div className="flex min-w-0 flex-col gap-1">
                <span className="font-medium [overflow-wrap:anywhere]">{condition.condition_text}</span>
                <span className="text-sm text-muted-foreground">
                  {condition.icd10_code ?? "Chưa có mã bệnh"}
                  {condition.onset_date && ` · Khởi phát ${formatDate(condition.onset_date)}`}
                  {condition.source === "DOCTOR" ? " · Bác sĩ ghi" : " · Người bệnh tự khai"}
                </span>
              </div>
              {!readOnly && condition.can_delete && (
                <DeleteEntryButton
                  appointmentId={appointmentId}
                  kind="CONDITION"
                  entryId={condition.id}
                  name={condition.condition_text}
                />
              )}
            </li>
          ))}
        </ul>
      )}
      {!readOnly && <AddCondition appointmentId={appointmentId} />}
    </Panel>
  );
}

export function MedicationPanel({ medications }: { medications: PatientSummary["current_medications"] }) {
  return (
    <Panel title="Thuốc đang dùng">
      <h2 className="text-xl font-semibold">Thuốc đang dùng</h2>
      {medications.length === 0 ? (
        <p>Không có đơn nào còn hiệu lực trong hệ thống.</p>
      ) : (
        <ul className="flex flex-col divide-y">
          {medications.map((item, index) => (
            <li key={index} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
              <span className="font-medium [overflow-wrap:anywhere]">{item.drug_name}</span>
              <span className="text-sm text-muted-foreground [overflow-wrap:anywhere]">
                {[
                  item.dose_quantity === null
                    ? item.dosage_per_time
                    : `${formatDecimal(item.dose_quantity)} ${item.dose_unit ?? ""}`.trim(),
                  item.time_slots.join(", "),
                  item.end_date && `đến ${formatDate(item.end_date)}`,
                  item.doctor_name,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function MeasurePanel({ health }: { health: Health }) {
  const measure = (value: number | null, unit: string) =>
    value === null ? UNDECLARED : `${formatDecimal(value)} ${unit}`.trim();

  return (
    <Panel title="Chỉ số trong hồ sơ">
      <h2 className="text-xl font-semibold">Chỉ số trong hồ sơ</h2>
      <dl className="flex flex-col divide-y *:py-2 *:first:pt-0 *:last:pb-0">
        <Row label="Nhóm máu" value={BLOOD_TYPE_LABELS[health.blood_type]} />
        <Row label="Chiều cao" value={measure(health.height_cm, "cm")} />
        <Row label="Cân nặng" value={measure(health.weight_kg, "kg")} />
        {health.bmi !== null && <Row label="BMI" value={measure(health.bmi, "")} />}
      </dl>
    </Panel>
  );
}

export function HistoryPanel({
  encounters,
  metrics,
}: {
  encounters: PatientSummary["recent_encounters"];
  metrics: PatientSummary["abnormal_metrics"];
}) {
  return (
    <Panel title="Lần khám trước">
      <h2 className="text-xl font-semibold">Lần khám trước</h2>
      {encounters.length === 0 ? (
        <p>Chưa có lần khám nào đã ký.</p>
      ) : (
        <ul className="flex flex-col divide-y">
          {encounters.map((item) => (
            <li key={item.appointment_id} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
              <span className="font-medium [overflow-wrap:anywhere]">
                {formatDate(item.appointment_date)}
                {item.icd10_code && ` · ${item.icd10_code} – ${item.icd10_name}`}
              </span>
              {item.diagnosis_text && <span className="[overflow-wrap:anywhere]">{item.diagnosis_text}</span>}
              {item.doctor_advice && (
                <span className="[overflow-wrap:anywhere]">Lời dặn: {item.doctor_advice}</span>
              )}
              <span className="text-sm text-muted-foreground">
                {item.specialty_name} · {item.doctor_name}
              </span>
            </li>
          ))}
        </ul>
      )}
      {metrics.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="font-semibold">Xét nghiệm bất thường gần nhất</h3>
          <ul className="flex flex-col divide-y">
            {metrics.map((item) => (
              <li
                key={`${item.lab_test_id}-${item.code}`}
                className="flex flex-wrap items-center justify-between gap-2 py-2"
              >
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  {item.name}: {typeof item.value === "number" ? formatDecimal(item.value) : item.value} {item.unit}
                </span>
                <Badge variant="warning">{item.flag === "LOW" ? "Thấp" : "Cao"}</Badge>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  );
}
