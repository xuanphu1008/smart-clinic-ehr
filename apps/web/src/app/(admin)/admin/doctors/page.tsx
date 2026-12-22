import { fetchDoctors } from "@smart-clinic/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Bác sĩ – Smart Clinic",
};

export default function Page() {
  return (
    <Suspense fallback={<p>Đang tải…</p>}>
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
        <h1 id="doctors-title" tabIndex={-1} className="text-2xl font-semibold">
          Bác sĩ
        </h1>
        <Button asChild>
          <Link href="/admin/doctors/new">Thêm bác sĩ</Link>
        </Button>
      </div>
      {doctors.length === 0 ? (
        <p className="text-sm text-muted-foreground">Chưa có bác sĩ nào.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {doctors.map((doctor) => (
            <li key={doctor.id}>
              <Link
                href={`/admin/doctors/${doctor.id}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4 hover:bg-muted"
              >
                <span className="min-w-0 font-medium [overflow-wrap:anywhere]">
                  {doctor.fullName}
                  <span className="ml-2 text-sm font-normal text-muted-foreground">
                    {doctor.specialtyName}
                  </span>
                </span>
                {!doctor.isActive && <Badge variant="secondary">Ngừng nhận lịch</Badge>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
