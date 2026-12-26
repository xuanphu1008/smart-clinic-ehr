"use client";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { deactivateScheduleAction } from "./actions";

type Props = { doctorId: string; scheduleId: string; label: string };

export function DeactivateScheduleButton({ doctorId, scheduleId, label }: Props) {
  return (
    <ConfirmDialog
      trigger={
        <Button variant="outline" size="sm" className="text-foreground" aria-label={`Tắt ca ${label}`}>
          Tắt ca
        </Button>
      }
      title={`Tắt ca ${label}?`}
      description="Bệnh nhân không đặt được lịch vào ca này nữa. Muốn dùng lại thì thêm ca mới."
      action={deactivateScheduleAction}
      fields={{ doctorId, scheduleId }}
      submitLabel="Tắt ca"
    />
  );
}
