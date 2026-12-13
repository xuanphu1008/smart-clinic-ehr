"use client";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { revokeShareLinkAction } from "./share-actions";

export function RevokeShareLinkButton({
  profileId,
  linkId,
  createdAt,
}: {
  profileId: string;
  linkId: string;
  createdAt: string;
}) {
  return (
    <ConfirmDialog
      trigger={
        <Button
          variant="outline"
          size="sm"
          aria-label={`Thu hồi liên kết tạo lúc ${createdAt}`}
        >
          Thu hồi
        </Button>
      }
      title={`Thu hồi liên kết tạo lúc ${createdAt}?`}
      description="Ai đang giữ liên kết này sẽ không xem được hồ sơ nữa. Bạn có thể tạo liên kết mới sau."
      action={revokeShareLinkAction}
      fields={{ profileId, linkId }}
      submitLabel="Thu hồi"
    />
  );
}
