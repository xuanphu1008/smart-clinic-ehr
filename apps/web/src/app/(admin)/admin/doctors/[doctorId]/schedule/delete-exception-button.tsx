"use client";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { deleteExceptionAction } from "./actions";

type Props = { doctorId: string; exceptionId: string; label: string };

export function DeleteExceptionButton({ doctorId, exceptionId, label }: Props) {
  return (
    <ConfirmDialog
      trigger={
        <Button variant="outline" size="sm" aria-label={`Xóa ngày nghỉ ${label}`}>
          Xóa
        </Button>
      }
      title={`Xóa ngày nghỉ ${label}?`}
      description="Các khung giờ trong ngày này sẽ nhận lịch khám trở lại."
      action={deleteExceptionAction}
      fields={{ doctorId, exceptionId }}
      submitLabel="Xóa"
    />
  );
}
