import { fetchProfile } from "@smart-clinic/shared";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ProfileForm } from "../../profile-form";

export const metadata: Metadata = {
  title: "Sửa hồ sơ – Smart Clinic",
};

export default function Page({
  params,
}: PageProps<"/patient/profiles/[profileId]/edit">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EditProfile params={params} />
    </Suspense>
  );
}

async function EditProfile({
  params,
}: {
  params: PageProps<"/patient/profiles/[profileId]/edit">["params"];
}) {
  const { profileId } = await params;
  const user = await requireRole("patient");
  const profile = await fetchProfile(await createClient(), user.id, profileId);
  if (!profile || !profile.isOwner) notFound();

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <h1 className="text-title">Sửa thông tin hành chính</h1>
      <ProfileForm
        profileId={profile.id}
        isSelf={profile.relationship === "self"}
        cancelHref={`/patient/profiles/${profile.id}`}
        initial={{
          fullName: profile.fullName,
          dateOfBirth: profile.dateOfBirth,
          gender: profile.gender,
          relationship: profile.relationship === "self" ? "" : profile.relationship,
          phone: profile.phone ?? "",
          insuranceNumber: profile.insuranceNumber ?? "",
        }}
      />
    </div>
  );
}
