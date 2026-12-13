"use client";

import { Button } from "@/components/ui/button";

export default function Error({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-4 px-6 py-16">
      <h1 className="text-2xl font-semibold">Có lỗi xảy ra</h1>
      <p>Chưa tải được trang này. Vui lòng thử lại.</p>
      <Button onClick={() => retry()} className="w-fit">
        Thử lại
      </Button>
    </main>
  );
}
