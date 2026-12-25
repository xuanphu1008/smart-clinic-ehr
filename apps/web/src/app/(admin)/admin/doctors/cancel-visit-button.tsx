"use client";

import { useId } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cancelStuckVisitAction } from "./actions";

export function CancelVisitButton({ appointmentId, patientName }: { appointmentId: string; patientName: string }) {
  const reasonId = useId();

  return (
    <ConfirmDialog
      trigger={
        <Button variant="outline" size="sm" aria-label={`Hủy ca khám của ${patientName}`}>
          Hủy ca
        </Button>
      }
      title={`Hủy ca khám của ${patientName}?`}
      description="Lịch khám chuyển sang đã hủy, chỉ định xét nghiệm đang chờ cũng bị hủy. Phần bác sĩ đã ghi vẫn nằm trong bệnh án chưa ký. Người bệnh và lễ tân xem được lý do này."
      action={cancelStuckVisitAction}
      fields={{ appointmentId }}
      submitLabel="Hủy ca"
    >
      <Field>
        <Label htmlFor={reasonId}>Lý do hủy</Label>
        <Input id={reasonId} name="reason" autoComplete="off" maxLength={500} required />
      </Field>
    </ConfirmDialog>
  );
}
