import type { AppRole } from "@smart-clinic/shared";
import { PortalHeader, PortalMain } from "@/components/portal-header";
import { ReloadOnRestore } from "@/components/reload-on-restore";
import { requireRole } from "@/lib/auth";

export async function RoleGate({
  role,
  children,
}: {
  role: AppRole;
  children: React.ReactNode;
}) {
  const user = await requireRole(role);

  return (
    <>
      <ReloadOnRestore />
      <PortalHeader role={role} fullName={user.fullName} />
      <PortalMain role={role}>{children}</PortalMain>
    </>
  );
}
