import type { AppRole } from "@smart-clinic/shared";
import { logout } from "@/app/(auth)/actions";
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
        <form action={logout}>
          <button type="submit" className="rounded border px-3 py-1.5">
            Đăng xuất
          </button>
        </form>
      </header>
      <main className="p-6">{children}</main>
    </>
  );
}
