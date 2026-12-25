import { fetchDoctors, fetchStuckVisits, type ReceptionAppointment } from "@smart-clinic/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { RowItem, RowLink, RowList } from "@/components/row-list";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth";
import { formatDate, formatTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { CancelVisitButton } from "./cancel-visit-button";

export const metadata: Metadata = {
  title: "Bác sĩ – Smart Clinic",
};

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DoctorsPage />
    </Suspense>
  );
}

function StuckVisits({ visits }: { visits: ReceptionAppointment[] }) {
  if (visits.length === 0) return null;

  return (
    <section aria-label="Ca khám dở của bác sĩ đã bị khóa" className="flex flex-col gap-2">
      <h2 className="text-xl font-semibold">Ca khám dở của bác sĩ đã bị khóa</h2>
      <p className="text-sm text-muted-foreground">
        Bác sĩ không đăng nhập được nên không kết thúc được ca. Mở khóa lại cho bác sĩ, hoặc hủy ca.
      </p>
      <RowList>
        {visits.map((visit) => (
          <RowItem key={visit.id}>
            <span className="min-w-0 flex-1 basis-48 [overflow-wrap:anywhere]">
              <span className="block font-medium">{visit.profileFullName}</span>
              <span className="block text-sm text-muted-foreground">
                {visit.doctorFullName} · {formatTime(visit.slotStartTime)} ngày {formatDate(visit.appointmentDate)}
              </span>
            </span>
            <StatusBadge status={visit.status} />
            <CancelVisitButton appointmentId={visit.id} patientName={visit.profileFullName} />
          </RowItem>
        ))}
      </RowList>
    </section>
  );
}

async function DoctorsPage() {
  await requireRole("admin");
  const supabase = await createClient();
  const [doctors, stuckVisits] = await Promise.all([fetchDoctors(supabase), fetchStuckVisits(supabase)]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 id="doctors-title" tabIndex={-1} className="text-title">
          Bác sĩ
        </h1>
        <Button asChild>
          <Link href="/admin/doctors/new">Thêm bác sĩ</Link>
        </Button>
      </div>
      <StuckVisits visits={stuckVisits} />
      {doctors.length === 0 ? (
        <p className="text-sm text-muted-foreground">Chưa có bác sĩ nào.</p>
      ) : (
        <RowList>
          {doctors.map((doctor) => (
            <RowLink
              key={doctor.id}
              href={`/admin/doctors/${doctor.id}`}
              className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 md:grid-cols-[minmax(0,2fr)_minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1.5fr)]"
            >
              <span className="col-start-1 row-start-1 min-w-0 font-medium [overflow-wrap:anywhere]">
                {doctor.fullName}
              </span>
              <span className="col-span-2 row-start-2 flex flex-wrap gap-x-3 text-sm text-muted-foreground md:contents md:text-base">
                <span className="min-w-0 [overflow-wrap:anywhere] md:col-start-2 md:row-start-1 md:text-foreground">
                  {doctor.specialtyName}
                </span>
                <span
                  className={`min-w-0 [overflow-wrap:anywhere] md:col-start-3 md:row-start-1 ${doctor.roomNumber ? "md:text-foreground" : "md:text-sm"}`}
                >
                  {doctor.roomNumber ? `Phòng ${doctor.roomNumber}` : "Chưa có phòng"}
                </span>
              </span>
              <Badge
                variant={doctor.isActive ? "soft" : "neutral"}
                className="col-start-2 row-start-1 justify-self-end md:col-start-4"
              >
                {doctor.isActive ? "Đang nhận lịch" : "Ngừng nhận lịch"}
              </Badge>
            </RowLink>
          ))}
        </RowList>
      )}
    </div>
  );
}
