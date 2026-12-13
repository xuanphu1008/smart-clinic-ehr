import type { AppRole } from "@smart-clinic/shared";
import { LogoutButton } from "@/components/logout-button";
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
      <header className="flex items-center justify-between gap-4 border-b px-6 py-3">
        <span className="min-w-0 truncate">{user.fullName}</span>
        <LogoutButton />
      </header>
      <main className="p-6">{children}</main>
    </>
  );
}
