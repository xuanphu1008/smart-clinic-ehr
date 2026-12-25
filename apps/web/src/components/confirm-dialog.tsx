"use client";

import { useActionState, useEffect, useLayoutEffect, useState } from "react";
import { SubmitButton } from "@/components/submit-button";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { keepOnFailure, keepTyped } from "@/lib/keep-on-failure";

type State = { message: string };

type Props = {
  trigger: React.ReactNode;
  title: React.ReactNode;
  description: React.ReactNode;
  action: (previous: State, formData: FormData) => Promise<State>;
  fields: Record<string, string>;
  submitLabel: string;
  children?: React.ReactNode;
};

export function ConfirmDialog({ trigger, ...props }: Props) {
  const [open, setOpen] = useState(false);
  const [locked, setLocked] = useState(false);

  useLayoutEffect(() => () => setOpen(false), []);

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!locked) setOpen(next);
      }}
    >
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <ConfirmForm {...props} onPending={setLocked} />
      </AlertDialogContent>
    </AlertDialog>
  );
}

function ConfirmForm({
  title,
  description,
  action,
  fields,
  submitLabel,
  children,
  onPending,
}: Omit<Props, "trigger"> & { onPending: (pending: boolean) => void }) {
  const [state, formAction, pending] = useActionState(keepOnFailure(action), { message: "" });

  useEffect(() => {
    onPending(pending);
    return () => onPending(false);
  }, [pending, onPending]);

  return (
    <form action={formAction} onReset={keepTyped} noValidate className="contents">
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <AlertDialogHeader>
        <AlertDialogTitle className="[overflow-wrap:anywhere]">
          {title}
        </AlertDialogTitle>
        <AlertDialogDescription>{description}</AlertDialogDescription>
      </AlertDialogHeader>
      {children}
      <div role="alert" className="text-sm text-destructive">
        {state.message}
      </div>
      <AlertDialogFooter>
        <AlertDialogCancel disabled={pending}>Giữ lại</AlertDialogCancel>
        <SubmitButton variant="destructive">{submitLabel}</SubmitButton>
      </AlertDialogFooter>
    </form>
  );
}
