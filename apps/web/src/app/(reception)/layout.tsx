import { Suspense } from "react";
import { RoleGate } from "@/components/role-gate";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className="p-6">Đang tải…</p>}>
      <RoleGate role="receptionist">{children}</RoleGate>
    </Suspense>
  );
}
