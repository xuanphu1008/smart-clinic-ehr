import { fetchPendingDeletions, formatVietnamTime } from "@smart-clinic/shared";
import type { Metadata } from "next";
import { Suspense } from "react";
import { RemovalHeading } from "@/components/focus-on-removal";
import { PageSkeleton } from "@/components/page-skeleton";
import { RowItem, RowList } from "@/components/row-list";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CompleteRequestButton } from "./complete-request-button";

export const metadata: Metadata = {
  title: "Yêu cầu xóa tài khoản – Smart Clinic",
};

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AccountRequestsPage />
    </Suspense>
  );
}

async function AccountRequestsPage() {
  await requireRole("admin");
  const requests = await fetchPendingDeletions(await createClient());

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-title">Yêu cầu xóa tài khoản</h1>
        <p className="text-sm text-muted-foreground">
          Bệnh nhân gửi yêu cầu từ ứng dụng di động. Yêu cầu cũ nhất ở trên cùng.
        </p>
      </div>
      <section className="flex flex-col gap-2">
        <RemovalHeading ids={requests.map((request) => request.id)} className="text-xl font-semibold">
          Đang chờ xử lý
        </RemovalHeading>
        {requests.length === 0 ? (
          <p className="text-sm text-muted-foreground">Chưa có yêu cầu nào.</p>
        ) : (
          <RowList>
            {requests.map((request) => (
              <RowItem key={request.id}>
                <span className="min-w-0 flex-1 basis-48 [overflow-wrap:anywhere]">
                  <span className="block font-medium">{request.fullName}</span>
                  <span className="block text-sm text-muted-foreground">{request.email}</span>
                  <span className="block text-sm text-muted-foreground">
                    Gửi lúc {formatVietnamTime(request.requestedAt)}
                  </span>
                </span>
                <CompleteRequestButton requestId={request.id} fullName={request.fullName} />
              </RowItem>
            ))}
          </RowList>
        )}
      </section>
    </div>
  );
}
