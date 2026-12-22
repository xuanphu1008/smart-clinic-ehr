"use client";

import { useId } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cancelAppointmentAction } from "./actions";

export function CancelAppointmentButton({ appointmentId }: { appointmentId: string }) {
  const reasonId = useId();

  return (
    <ConfirmDialog
      trigger={<Button variant="destructive">Hủy lịch hẹn</Button>}
      title="Hủy lịch hẹn này?"
      description="Vui lòng cho biết lý do hủy."
      action={cancelAppointmentAction}
      fields={{ appointmentId }}
      submitLabel="Hủy lịch hẹn"
    >
      <Field>
        <Label htmlFor={reasonId}>Lý do hủy</Label>
        <Input id={reasonId} name="reason" autoComplete="off" required />
      </Field>
    </ConfirmDialog>
  );
}
