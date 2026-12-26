"use client";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { setStaffActiveAction } from "./actions";

type Props = { userId: string; fullName: string; isActive: boolean; isDoctor: boolean };

export function LockStaffButton({ userId, fullName, isActive, isDoctor }: Props) {
  const verb = isActive ? "Khóa" : "Mở khóa";

  return (
    <ConfirmDialog
      trigger={
        <Button variant="outline" size="sm" aria-label={`${verb} tài khoản ${fullName}`}>
          {verb}
        </Button>
      }
      title={`${verb} tài khoản của ${fullName}?`}
      description={
        isActive
          ? `Người này mất quyền dùng hệ thống ngay, kể cả khi đang đăng nhập.${isDoctor ? " Lịch hẹn đã đặt với bác sĩ này không tự hủy." : ""} Bạn mở khóa lại được.`
          : "Người này đăng nhập và làm việc lại được với vai trò cũ."
      }
      action={setStaffActiveAction}
      fields={{ userId, isActive: String(!isActive) }}
      submitLabel={verb}
    />
  );
}
