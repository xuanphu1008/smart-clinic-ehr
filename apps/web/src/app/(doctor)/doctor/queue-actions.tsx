"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { callPatientAction, completeAppointmentAction, sendToTestingAction, type ActionState } from "./actions";

function QueueActionForm({
  appointmentId,
  action,
  label,
}: {
  appointmentId: string;
  action: (previous: ActionState, formData: FormData) => Promise<ActionState>;
  label: string;
}) {
  const [state, formAction] = useActionState(action, { message: "" });

  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="appointmentId" value={appointmentId} />
      <SubmitButton size="sm">{label}</SubmitButton>
      {state.message && <span className="text-sm text-destructive">{state.message}</span>}
    </form>
  );
}

export function CallPatientButton({ appointmentId }: { appointmentId: string }) {
  return <QueueActionForm appointmentId={appointmentId} action={callPatientAction} label="Gọi vào khám" />;
}

export function CallBackButton({ appointmentId }: { appointmentId: string }) {
  return <QueueActionForm appointmentId={appointmentId} action={callPatientAction} label="Gọi lại" />;
}

export function SendToTestingButton({ appointmentId }: { appointmentId: string }) {
  return <QueueActionForm appointmentId={appointmentId} action={sendToTestingAction} label="Chuyển xét nghiệm" />;
}

export function CompleteAppointmentButton({ appointmentId }: { appointmentId: string }) {
  return <QueueActionForm appointmentId={appointmentId} action={completeAppointmentAction} label="Hoàn tất" />;
}
