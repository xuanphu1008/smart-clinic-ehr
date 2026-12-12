import type { AppRole } from "@smart-clinic/shared";
import { LogoutButton } from "@/components/logout-button";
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
      <header className="flex items-center justify-between gap-4 border-b px-6 py-3">
        <span>{user.fullName}</span>
        <LogoutButton />
      </header>
      <main className="p-6">{children}</main>
    </>
  );
}
