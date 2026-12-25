import {
  bodyMassIndex,
  type Encounter,
  formatDecimal,
  formatVietnamTime,
  fetchIngredients,
  fetchPatientSummary,
  prescriptionChangeDeadline,
} from "@smart-clinic/shared";
import { Row } from "@/components/detail-row";
import { RemovalHeading } from "@/components/focus-on-removal";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { ClosedNotice } from "./finish-visit";
import { PrescriptionChanges } from "./issue-prescription";
import { LabPanel } from "./lab-panel";
import { PrescriptionItems } from "./prescription-items";
import { AllergyPanel, ConditionPanel, healthKeyOf, MedicationPanel, Panel } from "./summary";
import { VITAL_FIELDS } from "./vital-fields";

const EMPTY = "Không ghi";
const LIST = "flex flex-col divide-y *:py-2 *:first:pt-0 *:last:pb-0";

function PrescriptionPanel({
  encounter,
  changeUntil,
  healthKey,
}: {
  encounter: Encounter;
  changeUntil: string | null;
  healthKey: string;
}) {
  const { appointment, record, prescription, cancelled_prescriptions: cancelled } = encounter;
  const signed = record.signed_at !== null;

  return (
    <Panel title="Đơn thuốc" className="overflow-visible">
      <RemovalHeading ids={prescription ? [prescription.id] : []} className="text-xl font-semibold">
        Đơn thuốc
      </RemovalHeading>
      {prescription ? (
        <>
          <p>
            {signed
              ? `Đơn ${prescription.prescription_code}` +
                (prescription.start_date && prescription.end_date
                  ? ` · từ ${formatDate(prescription.start_date)} đến ${formatDate(prescription.end_date)}`
                  : "")
              : "Đơn nháp, chưa ký nên không có hiệu lực."}
          </p>
          {prescription.override_warning_reason && (
            <p className="[overflow-wrap:anywhere]">
              Ký khi có cảnh báo mức cao. Lý do: {prescription.override_warning_reason}
            </p>
          )}
          <PrescriptionItems items={prescription.items} />
        </>
      ) : (
        <p>{cancelled.length > 0 ? "Không còn đơn nào có hiệu lực." : "Không kê đơn thuốc."}</p>
      )}
      {changeUntil && (
        <>
          <p className="text-sm text-muted-foreground">
            {prescription ? "Thay hoặc hủy đơn được" : "Kê đơn được"} tới {formatVietnamTime(changeUntil)}.
          </p>
          <PrescriptionChanges appointmentId={appointment.id} prescription={prescription} healthKey={healthKey} />
        </>
      )}
      {cancelled.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="font-semibold">Đơn đã hủy</h3>
          <ul className="flex flex-col divide-y">
            {cancelled.map((item) => (
              <li key={item.id} className="flex flex-col gap-1 py-3 [overflow-wrap:anywhere] first:pt-0 last:pb-0">
                <span className="font-medium">{item.prescription_code}</span>
                <span>
                  {item.items
                    .map((drug) => `${drug.drug_name} (${formatDecimal(drug.dose_quantity)} ${drug.dose_unit}/lần)`)
                    .join(", ")}
                </span>
                <span className="text-sm text-muted-foreground">Lý do hủy: {item.cancelled_reason}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  );
}

export async function ClosedEncounter({ encounter }: { encounter: Encounter }) {
  const { appointment, profile, record, prescription } = encounter;
  const changeUntil =
    prescription === null || prescription.status === "ACTIVE" ? prescriptionChangeDeadline(encounter) : null;
  const supabase = await createClient();
  const [summary, ingredients] = changeUntil
    ? await Promise.all([fetchPatientSummary(supabase, profile.id), fetchIngredients(supabase)])
    : [null, undefined];
  const { vital_signs: vitals } = record;
  const measured = VITAL_FIELDS.filter(({ key }) => vitals[key] !== undefined);
  const code = (item: { code: string; name_vi: string }) => `${item.code} – ${item.name_vi}`;

  return (
    <>
      <ClosedNotice>
        {record.signed_at !== null
          ? `Bệnh án đã ký lúc ${formatVietnamTime(record.signed_at)}, không sửa được nữa.`
          : "Ca khám này đã đóng khi chưa ký, không sửa được nữa."}
      </ClosedNotice>
      <Panel title="Khám và chẩn đoán">
        <h2 className="text-xl font-semibold">Khám và chẩn đoán</h2>
        <dl className={LIST}>
          <Row
            label="Chẩn đoán chính"
            value={record.icd10_code === null ? EMPTY : code({ code: record.icd10_code, name_vi: record.icd10_name ?? "" })}
          />
          <Row label="Bệnh kèm theo" value={record.secondary_icd10.map(code).join("; ") || EMPTY} />
          <Row label="Diễn giải chẩn đoán" value={record.diagnosis_text ?? EMPTY} />
          <Row label="Triệu chứng cơ năng" value={record.subjective_symptoms ?? EMPTY} />
          <Row label="Triệu chứng thực thể" value={record.objective_findings ?? EMPTY} />
          <Row label="Lời dặn" value={record.doctor_advice ?? EMPTY} />
          <Row label="Ngày tái khám" value={record.re_exam_date ? formatDate(record.re_exam_date) : EMPTY} />
        </dl>
      </Panel>
      {summary && (
        <>
          <AllergyPanel
            allergies={summary.health.allergies}
            appointmentId={appointment.id}
            ingredients={ingredients}
          />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
            <ConditionPanel conditions={summary.health.conditions} appointmentId={appointment.id} readOnly />
            <MedicationPanel medications={summary.current_medications} />
          </div>
        </>
      )}
      <PrescriptionPanel
        encounter={encounter}
        changeUntil={changeUntil}
        healthKey={summary ? healthKeyOf(summary.health) : ""}
      />
      <Panel title="Sinh hiệu">
        <h2 className="text-xl font-semibold">Sinh hiệu</h2>
        {measured.length === 0 ? (
          <p>{EMPTY}.</p>
        ) : (
          <dl className={LIST}>
            {measured.map(({ key, label }) => (
              <Row key={key} label={label} value={formatDecimal(vitals[key]!)} />
            ))}
            {vitals.weight_kg !== undefined && vitals.height_cm !== undefined && (
              <Row label="BMI" value={formatDecimal(bodyMassIndex(vitals.weight_kg, vitals.height_cm))} />
            )}
          </dl>
        )}
      </Panel>
      <LabPanel orders={encounter.lab_orders} appointmentId={appointment.id} profileId={profile.id} />
    </>
  );
}
