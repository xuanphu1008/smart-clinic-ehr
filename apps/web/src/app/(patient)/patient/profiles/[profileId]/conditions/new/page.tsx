import { fetchProfile } from "@smart-clinic/shared";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ConditionForm } from "../../../health-forms";

export const metadata: Metadata = {
  title: "Thêm bệnh nền – Smart Clinic",
};

export default function Page({
  params,
}: PageProps<"/patient/profiles/[profileId]/conditions/new">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewCondition params={params} />
    </Suspense>
  );
}

async function NewCondition({
  params,
}: {
  params: PageProps<"/patient/profiles/[profileId]/conditions/new">["params"];
}) {
  const { profileId } = await params;
  const user = await requireRole("patient");
  const profile = await fetchProfile(await createClient(), user.id, profileId);
  if (!profile || !profile.isOwner) notFound();

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <h1 className="text-title">Thêm bệnh nền</h1>
      <ConditionForm
        profileId={profile.id}
        cancelHref={`/patient/profiles/${profile.id}`}
        initial={{ conditionText: "", onsetDate: "" }}
      />
    </div>
  );
}
