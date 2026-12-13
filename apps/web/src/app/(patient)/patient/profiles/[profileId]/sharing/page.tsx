import { fetchMembers, fetchProfile } from "@smart-clinic/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RemovalHeading } from "@/components/focus-on-removal";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { InviteForm } from "../../invite-form";
import { RevokeMemberButton } from "../../revoke-member-button";

export const metadata: Metadata = {
  title: "Thành viên và chia sẻ – Smart Clinic",
};

export default function Page({
  params,
}: PageProps<"/patient/profiles/[profileId]/sharing">) {
  return (
    <Suspense fallback={<p>Đang tải…</p>}>
      <Sharing params={params} />
    </Suspense>
  );
}

async function Sharing({
  params,
}: {
  params: PageProps<"/patient/profiles/[profileId]/sharing">["params"];
}) {
  const { profileId } = await params;
  const user = await requireRole("patient");
  const supabase = await createClient();
  const profile = await fetchProfile(supabase, user.id, profileId);
  if (!profile || !profile.isOwner) notFound();
  const members = await fetchMembers(supabase, profile.id);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <Link href={`/patient/profiles/${profile.id}`} className="w-fit underline">
        ← Hồ sơ
      </Link>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">Thành viên và chia sẻ</h1>
        <p className="text-muted-foreground [overflow-wrap:anywhere]">
          {profile.fullName}
        </p>
      </div>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Mời người thân</h2>
        <p className="text-sm text-muted-foreground">
          Người được mời sẽ xem được toàn bộ dữ liệu sức khỏe của hồ sơ này,
          không sửa được.
        </p>
        <InviteForm profileId={profile.id} />
      </section>
      <section className="flex flex-col gap-2">
        <RemovalHeading
          ids={members.map((member) => member.id)}
          className="text-lg font-semibold"
        >
          Người được chia sẻ
        </RemovalHeading>
        {members.length === 0 ? (
          <p className="text-muted-foreground">Chưa mời ai.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {members.map((member) => (
              <li
                key={member.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="font-medium [overflow-wrap:anywhere]">
                    {member.fullName ?? member.email}
                  </span>
                  {member.fullName && (
                    <span className="text-sm text-muted-foreground [overflow-wrap:anywhere]">
                      {member.email}
                    </span>
                  )}
                  <Badge
                    variant={member.status === "ACTIVE" ? "secondary" : "outline"}
                    className="w-fit"
                  >
                    {member.status === "ACTIVE" ? "Đã liên kết" : "Chờ trả lời"}
                  </Badge>
                </div>
                <RevokeMemberButton
                  profileId={profile.id}
                  memberId={member.id}
                  email={member.email}
                  fullName={member.fullName}
                  invited={member.status === "INVITED"}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
