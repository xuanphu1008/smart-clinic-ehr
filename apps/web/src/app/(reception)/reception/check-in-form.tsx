"use client";

import { useActionState, useId } from "react";
import { FreshOnVisit } from "@/components/fresh-on-visit";
import { SubmitButton } from "@/components/submit-button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { checkInAction } from "./actions";

export function CheckInForm() {
  return (
    <FreshOnVisit>
      <CheckInFields />
    </FreshOnVisit>
  );
}

function CheckInFields() {
  const [state, formAction, pending] = useActionState(checkInAction, { message: "", result: null });
  const codeId = useId();
  const hintId = useId();

  return (
    <div className="flex flex-col gap-4">
      <form action={formAction} noValidate className="flex flex-col gap-3 rounded-xl border bg-card p-4">
        <Field>
          <Label htmlFor={codeId}>Mã phiếu khám</Label>
          <Input
            id={codeId}
            name="code"
            autoComplete="off"
            autoFocus
            required
            maxLength={8}
            readOnly={pending}
            className="text-xl tracking-wider uppercase"
            aria-describedby={hintId}
          />
          <p id={hintId} className="text-sm text-muted-foreground">
            Chỉ dùng cho lịch hẹn hôm nay.
          </p>
        </Field>
        <div role="alert" className="text-sm text-destructive">
          {state.message}
        </div>
        <SubmitButton size="lg">Check-in</SubmitButton>
      </form>
      {state.result && (
        <div role="status" className="rounded-2xl bg-deep p-6 text-deep-foreground [overflow-wrap:anywhere]">
          {state.result.queueNumber !== null && (
            <p className="text-number text-mint">Số {state.result.queueNumber}</p>
          )}
          <p className="font-semibold">{state.result.profileFullName ?? "Đã check-in"}</p>
          <p className="text-deep-muted">{state.result.doctorFullName}</p>
        </div>
      )}
    </div>
  );
}
