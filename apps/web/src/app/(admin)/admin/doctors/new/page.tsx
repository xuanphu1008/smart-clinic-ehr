import { fetchDoctorCandidates, fetchSpecialties } from "@smart-clinic/shared";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { NewDoctorForm } from "../doctor-form";

export const metadata: Metadata = {
  title: "Thêm bác sĩ – Smart Clinic",
};

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewDoctorPage />
    </Suspense>
  );
}

async function NewDoctorPage() {
  await requireRole("admin");
  const supabase = await createClient();
  const [specialties, candidates] = await Promise.all([
    fetchSpecialties(supabase),
    fetchDoctorCandidates(supabase),
  ]);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <h1 className="text-title">Thêm bác sĩ</h1>
      <NewDoctorForm
        specialties={specialties}
        candidates={candidates}
        cancelHref="/admin/doctors"
        initial={{
          userId: "",
          specialtyId: "",
          degree: "",
          licenseNumber: "",
          experienceYears: "",
          roomNumber: "",
          consultationFee: "",
          bio: "",
        }}
      />
    </div>
  );
}
