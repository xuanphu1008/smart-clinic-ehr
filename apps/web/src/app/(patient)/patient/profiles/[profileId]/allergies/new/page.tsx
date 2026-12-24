import { fetchIngredients, fetchProfile } from "@smart-clinic/shared";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AllergyForm } from "../../../health-forms";

export const metadata: Metadata = {
  title: "Thêm dị ứng – Smart Clinic",
};

export default function Page({
  params,
}: PageProps<"/patient/profiles/[profileId]/allergies/new">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewAllergy params={params} />
    </Suspense>
  );
}

async function NewAllergy({
  params,
}: {
  params: PageProps<"/patient/profiles/[profileId]/allergies/new">["params"];
}) {
  const { profileId } = await params;
  const user = await requireRole("patient");
  const supabase = await createClient();
  const profile = await fetchProfile(supabase, user.id, profileId);
  if (!profile || !profile.isOwner) notFound();
  const ingredients = await fetchIngredients(supabase);

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <h1 className="text-title">Thêm dị ứng</h1>
      <AllergyForm
        profileId={profile.id}
        ingredients={ingredients}
        cancelHref={`/patient/profiles/${profile.id}`}
        initial={{ ingredientId: "", allergenText: "", reaction: "", severity: "" }}
      />
    </div>
  );
}
