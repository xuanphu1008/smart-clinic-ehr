import { fetchDoctor, fetchExceptions, fetchSchedules, isProfileId } from "@smart-clinic/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ExceptionManager } from "./exception-form";
import { ScheduleManager } from "./schedule-form";

export const metadata: Metadata = {
  title: "Ca làm việc – Smart Clinic",
};

export default function Page({ params }: PageProps<"/admin/doctors/[doctorId]/schedule">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SchedulePage params={params} />
    </Suspense>
  );
}

async function SchedulePage({ params }: { params: PageProps<"/admin/doctors/[doctorId]/schedule">["params"] }) {
  const { doctorId } = await params;
  await requireRole("admin");
  if (!isProfileId(doctorId)) notFound();

  const supabase = await createClient();
  const [doctor, schedules, exceptions] = await Promise.all([
    fetchDoctor(supabase, doctorId),
    fetchSchedules(supabase, doctorId),
    fetchExceptions(supabase, doctorId),
  ]);
  if (!doctor) notFound();

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="min-w-0 text-title [overflow-wrap:anywhere]">Ca làm việc — {doctor.fullName}</h1>
        <Link href={`/admin/doctors/${doctor.id}`} className="text-sm underline">
          Sửa thông tin bác sĩ
        </Link>
      </div>
      <ScheduleManager doctorId={doctor.id} schedules={schedules} />
      <ExceptionManager doctorId={doctor.id} exceptions={exceptions} />
    </div>
  );
}
