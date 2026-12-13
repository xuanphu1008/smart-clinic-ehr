"use client";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { deleteProfileAction } from "./actions";

export function DeleteProfileButton({
  profileId,
  fullName,
}: {
  profileId: string;
  fullName: string;
}) {
  return (
    <ConfirmDialog
      trigger={<Button variant="destructive">Xóa hồ sơ</Button>}
      title={`Xóa hồ sơ ${fullName}?`}
      description="Người thân được liên kết sẽ không xem được nữa và các liên kết chia sẻ ngừng hoạt động. Bạn không tự khôi phục được hồ sơ."
      action={deleteProfileAction}
      fields={{ profileId }}
      submitLabel="Xóa hồ sơ"
    />
  );
}
