import { fetchProfile, fetchProfileHealth, isProfileId } from "@smart-clinic/shared";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { DeleteRecordButton } from "../../../delete-record-button";
import { ConditionForm } from "../../../health-forms";

export const metadata: Metadata = {
  title: "Sửa bệnh nền – Smart Clinic",
};

type Params = PageProps<"/patient/profiles/[profileId]/conditions/[recordId]">["params"];

export default function Page({
  params,
}: PageProps<"/patient/profiles/[profileId]/conditions/[recordId]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EditCondition params={params} />
    </Suspense>
  );
}

async function EditCondition({ params }: { params: Params }) {
  const { profileId, recordId } = await params;
  const user = await requireRole("patient");
  if (!isProfileId(recordId)) notFound();
  const supabase = await createClient();
  const profile = await fetchProfile(supabase, user.id, profileId);
  if (!profile || !profile.isOwner) notFound();
  const health = await fetchProfileHealth(supabase, profile.id);
  const condition = health.conditions.find(({ id }) => id === recordId);
  if (!condition || condition.source === "DOCTOR") notFound();

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <h1 className="text-title">Sửa bệnh nền</h1>
      <ConditionForm
        profileId={profile.id}
        recordId={condition.id}
        icd10Code={condition.icd10Code}
        cancelHref={`/patient/profiles/${profile.id}`}
        initial={{
          conditionText: condition.conditionText,
          onsetDate: condition.onsetDate ?? "",
        }}
      />
      <div>
        <DeleteRecordButton
          kind="condition"
          profileId={profile.id}
          recordId={condition.id}
          name={condition.conditionText}
        />
      </div>
    </div>
  );
}
