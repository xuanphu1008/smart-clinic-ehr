import { fetchStaffInvitations } from "@smart-clinic/shared";
import type { Metadata } from "next";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { InviteStaffForm } from "./invite-form";
import { RevokeInvitationButton } from "./revoke-invitation-button";

export const metadata: Metadata = {
  title: "Nhân viên – Smart Clinic",
};

const ROLE_LABELS: Record<string, string> = {
  receptionist: "Lễ tân",
  doctor: "Bác sĩ",
  admin: "Quản trị viên",
};

export default function Page() {
  return (
    <Suspense fallback={<p>Đang tải…</p>}>
      <StaffPage />
    </Suspense>
  );
}

async function StaffPage() {
  await requireRole("admin");
  const invitations = await fetchStaffInvitations(await createClient());

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <h1 id="staff-title" tabIndex={-1} className="text-2xl font-semibold">
        Nhân viên
      </h1>
      <InviteStaffForm />
      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">Lời mời chưa dùng</h2>
        {invitations.length === 0 ? (
          <p className="text-sm text-muted-foreground">Chưa có lời mời nào.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {invitations.map((invitation) => (
              <li
                key={invitation.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4"
              >
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  <span className="font-medium">{invitation.fullName}</span> ({invitation.email}) —{" "}
                  {ROLE_LABELS[invitation.role] ?? invitation.role}
                </span>
                <RevokeInvitationButton invitationId={invitation.id} email={invitation.email} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
