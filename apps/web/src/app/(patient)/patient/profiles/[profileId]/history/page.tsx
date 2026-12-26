import { fetchMedicalTimeline, fetchProfile, type MedicalTimeline } from "@smart-clinic/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MedicationList } from "@/components/medication-list";
import { PageSkeleton } from "@/components/page-skeleton";
import { Panel } from "@/components/panel";
import { RowLink, RowList } from "@/components/row-list";
import { requireRole } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Kết quả khám và thuốc – Smart Clinic",
};

export default function Page({ params }: PageProps<"/patient/profiles/[profileId]/history">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <History params={params} />
    </Suspense>
  );
}

function VisitRow({ visit }: { visit: MedicalTimeline["visits"][number] }) {
  const details = [
    visit.lab_tests.length > 0 && `Xét nghiệm: ${visit.lab_tests.join(", ")}`,
    visit.prescription_code && `Đơn thuốc ${visit.prescription_code}`,
  ].filter(Boolean);

  return (
    <RowLink href={`/patient/appointments/${visit.appointment_id}/result`}>
      <span className="flex min-w-0 flex-col gap-1 [overflow-wrap:anywhere]">
        <span className="font-medium">
          {formatDate(visit.appointment_date)} · {visit.icd10_name ?? visit.diagnosis_text ?? "Đã khám"}
        </span>
        <span className="text-sm text-muted-foreground">
          {visit.doctor_name} ({visit.specialty_name})
        </span>
        {details.length > 0 && <span className="text-sm text-muted-foreground">{details.join(" · ")}</span>}
      </span>
    </RowLink>
  );
}

async function History({ params }: Pick<PageProps<"/patient/profiles/[profileId]/history">, "params">) {
  const { profileId } = await params;
  const user = await requireRole("patient");
  const supabase = await createClient();
  const profile = await fetchProfile(supabase, user.id, profileId);
  const timeline = profile && (await fetchMedicalTimeline(supabase, profile.id));
  if (!timeline) notFound();

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <Link href={`/patient/profiles/${profile.id}`} className="w-fit underline">
        ← Hồ sơ
      </Link>
      <div className="flex flex-col gap-1 [overflow-wrap:anywhere]">
        <h1 className="text-title">Kết quả khám và thuốc</h1>
        <p className="font-medium">{profile.fullName}</p>
      </div>
      <Panel title="Thuốc đang dùng">
        <h2 className="text-xl font-semibold">Thuốc đang dùng</h2>
        {timeline.current_medications.length === 0 ? (
          <p>Không có đơn nào còn hiệu lực trong hệ thống.</p>
        ) : (
          <MedicationList medications={timeline.current_medications} />
        )}
      </Panel>
      <section className="flex flex-col gap-2">
        <h2 className="text-xl font-semibold">Các lần khám</h2>
        {timeline.visits.length === 0 ? (
          <p>Chưa có kết quả nào. Kết quả hiện ở đây sau khi bác sĩ ký bệnh án.</p>
        ) : (
          <RowList>
            {timeline.visits.map((visit) => (
              <VisitRow key={visit.appointment_id} visit={visit} />
            ))}
          </RowList>
        )}
      </section>
    </div>
  );
}
