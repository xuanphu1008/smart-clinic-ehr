"use client";

import { type AppRole, HOME_PATH_BY_ROLE } from "@smart-clinic/shared";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoutButton } from "@/components/logout-button";
import { cn } from "@/lib/utils";

type NavItem = { href: string; label: string; under?: string };

const NAV_ITEMS: Record<AppRole, NavItem[]> = {
  patient: [
    { href: "/patient", label: "Gia đình", under: "/patient/profiles" },
    { href: "/patient/appointments", label: "Lịch khám", under: "/patient/appointments" },
  ],
  receptionist: [
    { href: "/reception", label: "Điều phối" },
    { href: "/reception/book", label: "Đặt lịch hộ" },
    { href: "/reception/waiting-room", label: "Phòng chờ" },
  ],
  admin: [
    { href: "/admin/staff", label: "Nhân viên" },
    { href: "/admin/doctors", label: "Bác sĩ", under: "/admin/doctors" },
    { href: "/admin/account-requests", label: "Yêu cầu xóa" },
  ],
  doctor: [],
};

const WAITING_ROOM_PATH = "/reception/waiting-room";

const widthOf = (role: AppRole) => (role === "patient" ? "max-w-5xl" : "max-w-7xl");

export function PortalHeader({ role, fullName }: { role: AppRole; fullName: string }) {
  const pathname = usePathname();
  if (pathname === WAITING_ROOM_PATH) return null;
  const items = NAV_ITEMS[role];

  return (
    <header className="border-b bg-card">
      <div
        className={cn(
          "mx-auto flex w-full flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6",
          widthOf(role),
        )}
      >
        <Link href={HOME_PATH_BY_ROLE[role]} className="flex min-h-10 items-center font-semibold">
          Smart Clinic
        </Link>
        {items.length > 0 && (
          <nav aria-label="Điều hướng" className="order-last flex w-full flex-wrap gap-1 md:order-none md:w-auto">
            {items.map(({ href, label, under }) => {
              const current = pathname === href || (!!under && pathname.startsWith(`${under}/`));
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "inline-flex items-center rounded-full px-3 sm:px-4 transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                    role === "patient" ? "h-12" : "h-10",
                    current
                      ? "bg-secondary font-medium text-secondary-foreground"
                      : "text-muted-foreground hover:bg-muted",
                  )}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
        )}
        <div className="flex min-w-0 flex-1 items-center justify-end gap-3">
          <span className="min-w-0 truncate">{fullName}</span>
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}

export function PortalMain({ role, children }: { role: AppRole; children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <main
      className={cn(
        "mx-auto w-full p-4 sm:p-6",
        pathname !== WAITING_ROOM_PATH && widthOf(role),
      )}
    >
      {children}
    </main>
  );
}
