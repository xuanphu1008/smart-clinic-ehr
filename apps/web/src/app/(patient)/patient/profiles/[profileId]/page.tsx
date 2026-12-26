import {
  fetchProfile,
  fetchIngredients,
  fetchProfileHealth,
  GENDER_LABELS,
  RELATIONSHIP_LABELS,
} from "@smart-clinic/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { DeleteProfileButton } from "../delete-profile-button";
import { Row } from "@/components/detail-row";
import { HealthSections } from "./health-sections";

export const metadata: Metadata = {
  title: "Hồ sơ – Smart Clinic",
};

export default function Page({
  params,
}: PageProps<"/patient/profiles/[profileId]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ProfileDetail params={params} />
    </Suspense>
  );
}

async function ProfileDetail({
  params,
}: {
  params: PageProps<"/patient/profiles/[profileId]">["params"];
}) {
  const { profileId } = await params;
  const user = await requireRole("patient");
  const supabase = await createClient();
  const profile = await fetchProfile(supabase, user.id, profileId);
  if (!profile) notFound();
  const health = await fetchProfileHealth(supabase, profile.id);
  const ingredientNames = health.allergies.some((a) => a.ingredientId)
    ? Object.fromEntries(
        (await fetchIngredients(supabase)).map(({ id, name }) => [id, name]),
      )
    : {};

  return (
    <div className="flex flex-col gap-6">
      <Link href="/patient" className="w-fit underline">
        ← Hồ sơ gia đình
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="min-w-0 text-title [overflow-wrap:anywhere]">
          {profile.fullName}
        </h1>
        <Badge variant="neutral">
          {profile.isOwner ? RELATIONSHIP_LABELS[profile.relationship] : "Chỉ xem"}
        </Badge>
        <div className="flex flex-wrap gap-3 sm:ml-auto">
          <Button asChild variant="outline">
            <Link href={`/patient/profiles/${profile.id}/history`}>Kết quả khám và thuốc</Link>
          </Button>
          {profile.isOwner && (
            <Button asChild variant="outline">
              <Link href={`/patient/profiles/${profile.id}/sharing`}>
                Thành viên và chia sẻ
              </Link>
            </Button>
          )}
        </div>
      </div>
      <HealthSections
        health={health}
        ingredientNames={ingredientNames}
        profileId={profile.id}
        canEdit={profile.isOwner}
      >
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <CardTitle>Thông tin hành chính</CardTitle>
            {profile.isOwner && (
              <Button asChild variant="outline">
                <Link
                  href={`/patient/profiles/${profile.id}/edit`}
                  aria-label="Sửa thông tin hành chính"
                >
                  Sửa
                </Link>
              </Button>
            )}
          </CardHeader>
          <CardContent>
            <dl className="flex flex-col divide-y *:py-2 *:first:pt-0 *:last:pb-0">
              <Row label="Ngày sinh" value={formatDate(profile.dateOfBirth)} />
              <Row label="Giới tính" value={GENDER_LABELS[profile.gender]} />
              <Row label="Số điện thoại" value={profile.phone ?? "Chưa khai báo"} />
              <Row
                label="Số thẻ BHYT"
                value={profile.insuranceNumber ?? "Chưa khai báo"}
              />
            </dl>
          </CardContent>
        </Card>
      </HealthSections>
      {profile.isOwner && profile.relationship !== "self" && (
        <div>
          <DeleteProfileButton profileId={profile.id} fullName={profile.fullName} />
        </div>
      )}
    </div>
  );
}
