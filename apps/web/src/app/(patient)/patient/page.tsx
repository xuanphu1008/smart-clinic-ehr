import {
  type ProfileSummary,
  RELATIONSHIP_LABELS,
  fetchInvitations,
  fetchProfiles,
} from "@smart-clinic/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { RowLink, RowList } from "@/components/row-list";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Invitations } from "./profiles/invitations";

export const metadata: Metadata = {
  title: "Hồ sơ gia đình – Smart Clinic",
};

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ProfileList />
    </Suspense>
  );
}

function ProfileLink({ profile }: { profile: ProfileSummary }) {
  return (
    <RowLink href={`/patient/profiles/${profile.id}`}>
      <span className="min-w-0 font-medium [overflow-wrap:anywhere]">
        {profile.fullName}
      </span>
      <span className="shrink-0 text-sm text-muted-foreground">
        {profile.isOwner ? RELATIONSHIP_LABELS[profile.relationship] : "chỉ xem"}
      </span>
    </RowLink>
  );
}

async function ProfileList() {
  const user = await requireRole("patient");
  const supabase = await createClient();
  const [profiles, invitations] = await Promise.all([
    fetchProfiles(supabase, user.id),
    fetchInvitations(supabase),
  ]);
  const own = profiles.filter((profile) => profile.isOwner);
  const shared = profiles.filter((profile) => !profile.isOwner);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 id="patient-title" tabIndex={-1} className="text-title">
          Hồ sơ gia đình
        </h1>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/patient/appointments">Lịch hẹn</Link>
          </Button>
          <Button asChild>
            <Link href="/patient/profiles/new">Thêm hồ sơ</Link>
          </Button>
        </div>
      </div>
      <Invitations invitations={invitations} />
      <RowList>
        {own.map((profile) => (
          <ProfileLink key={profile.id} profile={profile} />
        ))}
      </RowList>
      {shared.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-xl font-semibold">Được chia sẻ với bạn</h2>
          <RowList>
            {shared.map((profile) => (
              <ProfileLink key={profile.id} profile={profile} />
            ))}
          </RowList>
        </section>
      )}
    </div>
  );
}
