import { fetchDoctors } from "@smart-clinic/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { RowLink, RowList } from "@/components/row-list";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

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

async function DoctorsPage() {
  await requireRole("admin");
  const doctors = await fetchDoctors(await createClient());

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
