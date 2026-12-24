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
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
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
            <RowLink key={doctor.id} href={`/admin/doctors/${doctor.id}`}>
              <span className="min-w-0 font-medium [overflow-wrap:anywhere]">
                {doctor.fullName}
                <span className="ml-2 text-sm font-normal text-muted-foreground">
                  {doctor.specialtyName}
                </span>
              </span>
              {!doctor.isActive && <Badge variant="neutral">Ngừng nhận lịch</Badge>}
            </RowLink>
          ))}
        </RowList>
      )}
    </div>
  );
}
