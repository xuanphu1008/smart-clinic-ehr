import { BLOOD_TYPE_LABELS, fetchProfile, fetchProfileHealth } from "@smart-clinic/shared";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { HealthInfoForm } from "../../health-forms";

export const metadata: Metadata = {
  title: "Sửa chỉ số – Smart Clinic",
};

export default function Page({
  params,
}: PageProps<"/patient/profiles/[profileId]/health">) {
  return (
    <Suspense fallback={<p>Đang tải…</p>}>
      <EditHealth params={params} />
    </Suspense>
  );
}

const decimal = (value: number | null) =>
  value === null ? "" : String(value).replace(".", ",");

async function EditHealth({
  params,
}: {
  params: PageProps<"/patient/profiles/[profileId]/health">["params"];
}) {
  const { profileId } = await params;
  const user = await requireRole("patient");
  const supabase = await createClient();
  const profile = await fetchProfile(supabase, user.id, profileId);
  if (!profile || !profile.isOwner) notFound();
  const health = await fetchProfileHealth(supabase, profile.id);

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <h1 className="text-2xl font-semibold">Sửa chỉ số</h1>
      <HealthInfoForm
        profileId={profile.id}
        cancelHref={`/patient/profiles/${profile.id}`}
        initial={{
          bloodType: health.bloodType in BLOOD_TYPE_LABELS ? health.bloodType : "UNKNOWN",
          heightCm: decimal(health.heightCm),
          weightKg: decimal(health.weightKg),
        }}
      />
    </div>
  );
}
