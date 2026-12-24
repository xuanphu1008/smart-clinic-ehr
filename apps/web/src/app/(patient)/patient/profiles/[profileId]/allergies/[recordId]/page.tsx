import {
  fetchIngredients,
  fetchProfile,
  fetchProfileHealth,
  isProfileId,
  sameName,
} from "@smart-clinic/shared";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { DeleteRecordButton } from "../../../delete-record-button";
import { AllergyForm } from "../../../health-forms";

export const metadata: Metadata = {
  title: "Sửa dị ứng – Smart Clinic",
};

type Params = PageProps<"/patient/profiles/[profileId]/allergies/[recordId]">["params"];

export default function Page({
  params,
}: PageProps<"/patient/profiles/[profileId]/allergies/[recordId]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EditAllergy params={params} />
    </Suspense>
  );
}

async function EditAllergy({ params }: { params: Params }) {
  const { profileId, recordId } = await params;
  const user = await requireRole("patient");
  if (!isProfileId(recordId)) notFound();
  const supabase = await createClient();
  const profile = await fetchProfile(supabase, user.id, profileId);
  if (!profile || !profile.isOwner) notFound();
  const [health, ingredients] = await Promise.all([
    fetchProfileHealth(supabase, profile.id),
    fetchIngredients(supabase),
  ]);
  const allergy = health.allergies.find(({ id }) => id === recordId);
  if (!allergy || allergy.source === "DOCTOR") notFound();
  const ingredientName = ingredients.find(
    ({ id }) => id === allergy.ingredientId,
  )?.name;

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <h1 className="text-title">Sửa dị ứng</h1>
      <AllergyForm
        profileId={profile.id}
        recordId={allergy.id}
        ingredients={ingredients}
        cancelHref={`/patient/profiles/${profile.id}`}
        initial={{
          ingredientId: allergy.ingredientId ?? "",
          allergenText:
            ingredientName !== undefined && sameName(allergy.allergenText, ingredientName)
              ? ""
              : allergy.allergenText,
          reaction: allergy.reaction ?? "",
          severity: allergy.severity ?? "",
        }}
      />
      <div>
        <DeleteRecordButton
          kind="allergy"
          profileId={profile.id}
          recordId={allergy.id}
          name={allergy.allergenText}
        />
      </div>
    </div>
  );
}
