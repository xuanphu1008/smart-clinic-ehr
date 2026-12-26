import {
  type Encounter,
  fetchAdherence,
  fetchEncounter,
  fetchIngredients,
  fetchLabTests,
  fetchPatientSummary,
  formatDecimal,
  GENDER_LABELS,
  isEncounterOpen,
  todayInVietnam,
} from "@smart-clinic/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { Panel } from "@/components/panel";
import { StatusBadge } from "@/components/status-badge";
import { requireRole } from "@/lib/auth";
import { ageLabel, formatDate, formatTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { ClosedEncounter } from "./closed-encounter";
import { DiagnosisForm } from "./diagnosis-form";
import { EncounterStateProvider } from "./encounter-state";
import { FinishVisit } from "./finish-visit";
import { LabPanel } from "./lab-panel";
import { PrescriptionForm } from "./prescription-form";
import {
  AllergyPanel,
  ConditionPanel,
  healthKeyOf,
  HistoryPanel,
  MeasurePanel,
  MedicationPanel,
} from "./summary";
import { VitalsForm } from "./vitals-form";

export const metadata: Metadata = {
  title: "Ca khám – Smart Clinic",
};

type Props = PageProps<"/doctor/encounters/[appointmentId]">;

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EncounterPage params={params} />
    </Suspense>
  );
}

function VisitHeader({ appointment, profile }: Encounter) {
  return (
    <>
      <Link href="/doctor" className="w-fit underline">
        ← Hàng đợi
      </Link>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="min-w-0 text-title [overflow-wrap:anywhere]">{profile.full_name}</h1>
          <StatusBadge status={appointment.status} />
        </div>
        <p>
          {GENDER_LABELS[profile.gender]} · {ageLabel(profile.date_of_birth, todayInVietnam())} · Sinh{" "}
          {formatDate(profile.date_of_birth)}
        </p>
        <p className="text-sm text-muted-foreground">
          {appointment.queue_number !== null && `Số ${appointment.queue_number} · `}
          {formatTime(appointment.slot_start_time)} ngày {formatDate(appointment.appointment_date)} ·{" "}
          {appointment.booking_code}
        </p>
      </div>
    </>
  );
}

const shown = (value: number | undefined) => (value === undefined ? "" : formatDecimal(value));

async function EncounterPage({ params }: Pick<Props, "params">) {
  const { appointmentId } = await params;
  await requireRole("doctor");
  const supabase = await createClient();
  const encounter = await fetchEncounter(supabase, appointmentId);
  if (!encounter) notFound();

  if (!isEncounterOpen(encounter)) {
    return (
      <EncounterStateProvider>
        <div className="flex flex-col gap-6">
          <VisitHeader {...encounter} />
          <ClosedEncounter encounter={encounter} />
        </div>
      </EncounterStateProvider>
    );
  }

  const { appointment, profile, record } = encounter;
  const today = todayInVietnam();
  const monthAgo = new Date(Date.parse(today) - 29 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const [summary, adherence, ingredients, labTests] = await Promise.all([
    fetchPatientSummary(supabase, profile.id),
    fetchAdherence(supabase, profile.id, monthAgo, today),
    fetchIngredients(supabase),
    fetchLabTests(supabase),
  ]);
  const { vital_signs: vitals } = record;

  return (
    <EncounterStateProvider>
      <div className="flex flex-col gap-6">
        <VisitHeader {...encounter} />
        <AllergyPanel allergies={summary.health.allergies} appointmentId={appointment.id} ingredients={ingredients} />
        {appointment.symptoms_note && (
          <Panel title="Lý do khám">
            <h2 className="text-xl font-semibold">Lý do khám</h2>
            <p className="[overflow-wrap:anywhere]">{appointment.symptoms_note}</p>
          </Panel>
        )}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
          <ConditionPanel conditions={summary.health.conditions} appointmentId={appointment.id} />
          <MedicationPanel medications={summary.current_medications} adherence={adherence} />
          <MeasurePanel health={summary.health} />
          <HistoryPanel encounters={summary.recent_encounters} metrics={summary.abnormal_metrics} />
        </div>
        <Panel title="Sinh hiệu">
          <h2 className="text-xl font-semibold">Sinh hiệu</h2>
          <VitalsForm
            appointmentId={appointment.id}
            initial={{
              pulse: shown(vitals.pulse),
              systolic: shown(vitals.systolic),
              diastolic: shown(vitals.diastolic),
              temperature: shown(vitals.temperature),
              respiratoryRate: shown(vitals.respiratory_rate),
              spo2: shown(vitals.spo2),
              weightKg: shown(vitals.weight_kg),
              heightCm: shown(vitals.height_cm),
            }}
          />
        </Panel>
        <Panel title="Khám và chẩn đoán" className="overflow-visible">
          <h2 className="text-xl font-semibold">Khám và chẩn đoán</h2>
          <DiagnosisForm
            appointmentId={appointment.id}
            visitDate={appointment.appointment_date}
            initial={{
              subjectiveSymptoms: record.subjective_symptoms ?? "",
              objectiveFindings: record.objective_findings ?? "",
              diagnosisText: record.diagnosis_text ?? "",
              doctorAdvice: record.doctor_advice ?? "",
              reExamDate: record.re_exam_date ?? "",
            }}
            initialPrimary={
              record.icd10_code === null ? null : { code: record.icd10_code, name_vi: record.icd10_name ?? "" }
            }
            initialSecondary={record.secondary_icd10}
          />
        </Panel>
        <LabPanel
          orders={encounter.lab_orders}
          tests={labTests}
          appointmentId={appointment.id}
          profileId={profile.id}
        />
        <Panel title="Đơn thuốc" className="overflow-visible">
          <h2 className="text-xl font-semibold">Đơn thuốc</h2>
          <PrescriptionForm
            appointmentId={appointment.id}
            initial={encounter.prescription?.items ?? []}
            healthKey={healthKeyOf(summary.health)}
          />
        </Panel>
        <Panel title="Kết thúc ca khám">
          <h2 className="text-xl font-semibold">Kết thúc ca khám</h2>
          <FinishVisit appointmentId={appointment.id} testing={appointment.status === "TESTING"} />
        </Panel>
      </div>
    </EncounterStateProvider>
  );
}
