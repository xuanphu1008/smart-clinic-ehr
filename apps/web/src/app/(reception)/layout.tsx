import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { RoleGate } from "@/components/role-gate";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={
      <div className="p-4 sm:p-6">
        <PageSkeleton />
      </div>
    }>
      <RoleGate role="receptionist">{children}</RoleGate>
    </Suspense>
  );
}
