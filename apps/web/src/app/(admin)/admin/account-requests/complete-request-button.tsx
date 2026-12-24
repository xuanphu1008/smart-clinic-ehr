"use client";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { completeRequestAction } from "./actions";

type Props = { requestId: string; fullName: string };

export function CompleteRequestButton({ requestId, fullName }: Props) {
  return (
    <ConfirmDialog
      trigger={
        <Button variant="outline" size="sm" aria-label={`Hoàn tất yêu cầu của ${fullName}`}>
          Hoàn tất
        </Button>
      }
      title={`Khóa tài khoản của ${fullName}?`}
      description="Người này không đăng nhập được nữa. Mọi quyền xem và liên kết chia sẻ bị thu hồi, lịch khám sắp tới bị hủy. Hồ sơ và dữ liệu sức khỏe vẫn được giữ."
      action={completeRequestAction}
      fields={{ requestId }}
      submitLabel="Khóa tài khoản"
    />
  );
}
