import { fetchDoctorRecord, fetchSpecialties, isProfileId } from "@smart-clinic/shared";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { PageSkeleton } from "@/components/page-skeleton";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { EditDoctorForm } from "../doctor-form";

export const metadata: Metadata = {
  title: "Sửa bác sĩ – Smart Clinic",
};

export default function Page({ params }: PageProps<"/admin/doctors/[doctorId]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EditDoctorPage params={params} />
    </Suspense>
  );
}

async function EditDoctorPage({ params }: { params: PageProps<"/admin/doctors/[doctorId]">["params"] }) {
  const { doctorId } = await params;
  await requireRole("admin");
  if (!isProfileId(doctorId)) notFound();

  const supabase = await createClient();
  const [doctor, specialties] = await Promise.all([fetchDoctorRecord(supabase, doctorId), fetchSpecialties(supabase)]);
  if (!doctor) notFound();

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <Link href="/admin/doctors" className="w-fit underline">
        ← Bác sĩ
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-title">Sửa thông tin bác sĩ</h1>
        <Button asChild variant="outline" size="sm">
          <Link href={`/admin/doctors/${doctor.id}/schedule`}>Ca làm việc</Link>
        </Button>
      </div>
      <EditDoctorForm
        doctorId={doctor.id}
        specialties={specialties}
        accountLabel={doctor.accountFullName}
        cancelHref="/admin/doctors"
        initial={{
          specialtyId: doctor.specialtyId,
          degree: doctor.degree ?? "",
          licenseNumber: doctor.licenseNumber ?? "",
          experienceYears: String(doctor.experienceYears),
          roomNumber: doctor.roomNumber ?? "",
          consultationFee: String(doctor.consultationFee),
          bio: doctor.bio ?? "",
          isActive: doctor.isActive ? "on" : "",
        }}
      />
    </div>
  );
}
