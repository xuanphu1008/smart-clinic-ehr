"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import type { Button } from "@/components/ui/button";
import { callPatientAction, completeAppointmentAction, sendToTestingAction, type ActionState } from "./actions";

type ButtonStyle = Pick<React.ComponentProps<typeof Button>, "variant" | "size">;

function QueueActionForm({
  appointmentId,
  action,
  label,
  variant,
  size = "sm",
}: ButtonStyle & {
  appointmentId: string;
  action: (previous: ActionState, formData: FormData) => Promise<ActionState>;
  label: string;
}) {
  const [state, formAction] = useActionState(action, { message: "" });

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="appointmentId" value={appointmentId} />
      <SubmitButton size={size} variant={variant}>
        {label}
      </SubmitButton>
      {state.message && (
        <span className="rounded-lg bg-destructive-soft px-3 py-1 text-sm text-destructive">{state.message}</span>
      )}
    </form>
  );
}

export function CallPatientButton({ appointmentId, variant }: ButtonStyle & { appointmentId: string }) {
  return <QueueActionForm appointmentId={appointmentId} action={callPatientAction} label="Gọi vào khám" variant={variant} />;
}

export function CallBackButton({ appointmentId }: { appointmentId: string }) {
  return <QueueActionForm appointmentId={appointmentId} action={callPatientAction} label="Gọi lại" variant="outline" />;
}

export function SendToTestingButton({ appointmentId }: { appointmentId: string }) {
  return <QueueActionForm appointmentId={appointmentId} action={sendToTestingAction} label="Chuyển xét nghiệm" variant="frost" size="default" />;
}

export function CompleteAppointmentButton({ appointmentId }: { appointmentId: string }) {
  return <QueueActionForm appointmentId={appointmentId} action={completeAppointmentAction} label="Hoàn tất" variant="frost" size="default" />;
}
