"use client";

import { useActionState } from "react";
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
import { Button } from "@/components/ui/button";
import { deleteAllergyAction, deleteConditionAction } from "./health-actions";

const KINDS = {
  allergy: { label: "Xóa dị ứng", action: deleteAllergyAction },
  condition: { label: "Xóa bệnh nền", action: deleteConditionAction },
};

type Props = {
  kind: keyof typeof KINDS;
  profileId: string;
  recordId: string;
  name: string;
};

export function DeleteRecordButton(props: Props) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="destructive">{KINDS[props.kind].label}</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <DeleteForm {...props} />
      </AlertDialogContent>
    </AlertDialog>
  );
}

function DeleteForm({ kind, profileId, recordId, name }: Props) {
  const { label, action } = KINDS[kind];
  const [state, formAction] = useActionState(action, { message: "" });

  return (
    <form action={formAction} className="contents">
      <input type="hidden" name="profileId" value={profileId} />
      <input type="hidden" name="recordId" value={recordId} />
      <AlertDialogHeader>
        <AlertDialogTitle className="[overflow-wrap:anywhere]">
          {label}: {name}?
        </AlertDialogTitle>
        <AlertDialogDescription>
          Mục này sẽ không còn hiện trong hồ sơ.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <div role="alert" className="text-sm text-destructive">
        {state.message}
      </div>
      <AlertDialogFooter>
        <AlertDialogCancel>Giữ lại</AlertDialogCancel>
        <SubmitButton variant="destructive">{label}</SubmitButton>
      </AlertDialogFooter>
    </form>
  );
}
