import { fetchStaffAccounts, fetchStaffInvitations } from "@smart-clinic/shared";
import type { Metadata } from "next";
import { Suspense } from "react";
import { RemovalHeading } from "@/components/focus-on-removal";
import { PageSkeleton } from "@/components/page-skeleton";
import { RowItem, RowList } from "@/components/row-list";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { InviteStaffForm } from "./invite-form";
import { LockStaffButton } from "./lock-staff-button";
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
    <Suspense fallback={<PageSkeleton />}>
      <StaffPage />
    </Suspense>
  );
}

async function StaffPage() {
  const user = await requireRole("admin");
  const supabase = await createClient();
  const [accounts, invitations] = await Promise.all([fetchStaffAccounts(supabase), fetchStaffInvitations(supabase)]);
  const now = new Date().toISOString();

  return (
    <div className="flex flex-col gap-6">
      <h1 id="staff-title" tabIndex={-1} className="text-title">
        Nhân viên
      </h1>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:self-start lg:overflow-y-auto">
          <h2 className="text-xl font-semibold">Mời nhân viên</h2>
          <InviteStaffForm />
        </div>
        <div className="flex min-w-0 flex-col gap-8">
          <section className="flex flex-col gap-2">
            <RemovalHeading
              ids={accounts.map(({ id, isActive }) => `${id} ${isActive}`)}
              className="text-xl font-semibold"
            >
              Tài khoản nhân viên
            </RemovalHeading>
            <RowList>
              {accounts.map((account) => (
                <RowItem key={account.id}>
                  <span className="min-w-0 flex-1 basis-48 [overflow-wrap:anywhere]">
                    <span className="block font-medium">{account.fullName}</span>
                    <span className="block text-sm text-muted-foreground">{account.email}</span>
                  </span>
                  <span className="flex flex-wrap items-center gap-2">
                    {!account.isActive && <Badge variant="destructive">Đã khóa</Badge>}
                    <Badge variant="neutral">{ROLE_LABELS[account.role] ?? account.role}</Badge>
                    {account.id === user.id ? (
                      <span className="text-sm text-muted-foreground">Tài khoản của bạn</span>
                    ) : (
                      <LockStaffButton
                        key={String(account.isActive)}
                        userId={account.id}
                        fullName={account.fullName}
                        isActive={account.isActive}
                        isDoctor={account.role === "doctor"}
                      />
                    )}
                  </span>
                </RowItem>
              ))}
            </RowList>
          </section>
          <section className="flex flex-col gap-2">
            <h2 className="text-xl font-semibold">Lời mời chưa dùng</h2>
            {invitations.length === 0 ? (
              <p className="text-sm text-muted-foreground">Chưa có lời mời nào.</p>
            ) : (
              <RowList>
                {invitations.map((invitation) => (
                  <RowItem key={invitation.id}>
                    <span className="min-w-0 flex-1 basis-48 [overflow-wrap:anywhere]">
                      <span className="block font-medium">{invitation.fullName}</span>
                      <span className="block text-sm text-muted-foreground">{invitation.email}</span>
                    </span>
                    <span className="flex flex-wrap items-center gap-2">
                      {invitation.expiresAt <= now && <Badge variant="warning">Đã hết hạn</Badge>}
                      <Badge variant="neutral">{ROLE_LABELS[invitation.role] ?? invitation.role}</Badge>
                      <RevokeInvitationButton invitationId={invitation.id} email={invitation.email} />
                    </span>
                  </RowItem>
                ))}
              </RowList>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
