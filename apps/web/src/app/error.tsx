"use client";

import { PublicShell } from "@/components/public-shell";
import { Button } from "@/components/ui/button";

export default function Error({ retry }: { error: unknown; retry: () => void }) {
  return (
    <PublicShell>
      <h1 className="text-title">Có lỗi xảy ra</h1>
      <p>Chưa tải được trang này. Vui lòng thử lại.</p>
      <Button onClick={() => retry()} className="w-fit">
        Thử lại
      </Button>
    </PublicShell>
  );
}
