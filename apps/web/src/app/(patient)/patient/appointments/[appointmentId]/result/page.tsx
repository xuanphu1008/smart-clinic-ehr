import { fetchVisitResult, formatDecimal } from "@smart-clinic/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Row } from "@/components/detail-row";
import { LabResult } from "@/components/lab-result";
import { PageSkeleton } from "@/components/page-skeleton";
import { Panel } from "@/components/panel";
import { PrescriptionItems } from "@/components/prescription-items";
import { PrescriptionPdfLink } from "@/components/prescription-pdf-link";
import { VitalSigns } from "@/components/vital-signs";
import { requireRole } from "@/lib/auth";
import { formatDate, formatTime, weekdayOf } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Kết quả khám – Smart Clinic",
};

const LIST = "flex flex-col divide-y *:py-2 *:first:pt-0 *:last:pb-0";
const HEADING = "text-xl font-semibold";

export default function Page({ params }: PageProps<"/patient/appointments/[appointmentId]/result">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <VisitResultPage params={params} />
    </Suspense>
  );
}

async function VisitResultPage({ params }: Pick<PageProps<"/patient/appointments/[appointmentId]/result">, "params">) {
  const { appointmentId } = await params;
  await requireRole("patient");
  const visit = await fetchVisitResult(await createClient(), appointmentId);
  if (!visit) notFound();
  const { appointment, profile, doctor, record, prescription, cancelled_prescriptions: cancelled } = visit;
  const code = (item: { code: string; name_vi: string }) => `${item.code} – ${item.name_vi}`;
  const optional = [
    ["Bệnh kèm theo", record.secondary_icd10.map(code).join("; ")],
    ["Diễn giải của bác sĩ", record.diagnosis_text],
    ["Triệu chứng đã khai", record.subjective_symptoms],
    ["Bác sĩ khám thấy", record.objective_findings],
  ] as const;

  return (
    <div className="flex flex-col gap-6">
      <Link href={`/patient/appointments/${appointment.id}`} className="w-fit underline">
        ← Phiếu khám
      </Link>
      <div className="flex flex-col gap-1 [overflow-wrap:anywhere]">
        <h1 className="text-title">Kết quả khám</h1>
        <p className="font-medium">{profile.full_name}</p>
        <p className="text-muted-foreground">
          {weekdayOf(appointment.appointment_date)}, {formatDate(appointment.appointment_date)} ·{" "}
          {formatTime(appointment.slot_start_time)} · {[doctor.degree, doctor.full_name].filter(Boolean).join(" ")} (
          {doctor.specialty_name})
        </p>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          <Panel title="Chẩn đoán và lời dặn">
            <h2 className={HEADING}>Chẩn đoán và lời dặn</h2>
            <dl className={LIST}>
              <Row
                label="Chẩn đoán"
                value={
                  record.icd10_code
                    ? code({ code: record.icd10_code, name_vi: record.icd10_name ?? "" })
                    : "Không ghi"
                }
              />
              <Row label="Lời dặn" value={record.doctor_advice ?? "Không ghi"} />
              <Row
                label="Ngày tái khám"
                value={record.re_exam_date ? formatDate(record.re_exam_date) : "Không hẹn"}
              />
              {optional.map(([label, value]) => value && <Row key={label} label={label} value={value} />)}
            </dl>
          </Panel>
          <Panel title="Đơn thuốc">
            <h2 className={HEADING}>Đơn thuốc</h2>
            {prescription ? (
              <>
                <p>
                  Đơn {prescription.prescription_code}
                  {prescription.start_date &&
                    prescription.end_date &&
                    ` · từ ${formatDate(prescription.start_date)} đến ${formatDate(prescription.end_date)}`}
                </p>
                <PrescriptionItems items={prescription.items} />
                <PrescriptionPdfLink portal="patient" prescription={prescription} />
                <p className="text-sm text-muted-foreground">
                  Trên đơn có mã QR để nhà thuốc kiểm tra. Chỉ đưa đơn cho người bạn muốn cho xem.
                </p>
              </>
            ) : (
              <p>
                {cancelled.length > 0
                  ? "Đơn đã bị hủy, hiện không có đơn nào thay thế. Hãy hỏi lại phòng khám trước khi dùng thuốc."
                  : "Bác sĩ không kê đơn thuốc."}
              </p>
            )}
            {cancelled.length > 0 && (
              <div className="flex flex-col gap-2">
                <h3 className="font-semibold">Đơn đã hủy, không dùng nữa</h3>
                <ul className="flex flex-col divide-y">
                  {cancelled.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-col gap-1 py-3 [overflow-wrap:anywhere] first:pt-0 last:pb-0"
                    >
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
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <Panel title="Xét nghiệm">
            <h2 className={HEADING}>Xét nghiệm</h2>
            {visit.lab_orders.length === 0 ? (
              <p>Không có xét nghiệm nào.</p>
            ) : (
              <ul className="flex flex-col divide-y">
                {visit.lab_orders.map((order) => (
                  <LabResult
                    key={order.id}
                    order={order}
                    fileHref={`/patient/appointments/${appointment.id}/result/labs/${order.id}`}
                  />
                ))}
              </ul>
            )}
          </Panel>
          <Panel title="Sinh hiệu">
            <h2 className={HEADING}>Sinh hiệu</h2>
            <VitalSigns vitals={record.vital_signs} />
          </Panel>
        </div>
      </div>
    </div>
  );
}
