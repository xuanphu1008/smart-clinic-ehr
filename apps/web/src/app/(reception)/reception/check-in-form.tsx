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

  return (
    <form action={formAction} noValidate className="flex flex-col gap-3 rounded-lg border bg-card p-4">
      <Field>
        <Label htmlFor={codeId}>Mã phiếu khám</Label>
        <Input
          id={codeId}
          name="code"
          autoComplete="off"
          autoFocus
          required
          maxLength={8}
          disabled={pending}
          className="text-lg uppercase"
        />
      </Field>
      <div role="alert" className="text-sm text-destructive">
        {state.message}
      </div>
      {state.result && (
        <div role="status" className="rounded-md bg-muted p-3 text-lg">
          <p className="font-semibold">{state.result.profileFullName}</p>
          <p>{state.result.doctorFullName}</p>
          {state.result.queueNumber !== null && (
            <p className="text-3xl font-bold">Số {state.result.queueNumber}</p>
          )}
        </div>
      )}
      <div>
        <SubmitButton size="lg">Check-in</SubmitButton>
      </div>
    </form>
  );
}
