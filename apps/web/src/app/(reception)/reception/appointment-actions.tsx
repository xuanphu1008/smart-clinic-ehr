"use client";

import { useActionState, useId } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { callPatientAction, cancelAtDeskAction } from "./actions";

export function CallPatientButton({ appointmentId, variant }: { appointmentId: string; variant: "default" | "outline" }) {
  const [state, formAction] = useActionState(callPatientAction, { message: "" });

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="appointmentId" value={appointmentId} />
      <SubmitButton size="sm" variant={variant}>Gọi vào khám</SubmitButton>
      {state.message && <span className="text-sm text-destructive">{state.message}</span>}
    </form>
  );
}

export function CancelAtDeskButton({ appointmentId }: { appointmentId: string }) {
  const reasonId = useId();

  return (
    <ConfirmDialog
      trigger={
        <Button variant="ghost" size="sm" className="px-3 text-destructive">
          Hủy
        </Button>
      }
      title="Hủy lịch hẹn này?"
      description="Vui lòng cho biết lý do hủy."
      action={cancelAtDeskAction}
      fields={{ appointmentId }}
      submitLabel="Hủy"
    >
      <Field>
        <Label htmlFor={reasonId}>Lý do hủy</Label>
        <Input id={reasonId} name="reason" autoComplete="off" required />
      </Field>
    </ConfirmDialog>
  );
}
