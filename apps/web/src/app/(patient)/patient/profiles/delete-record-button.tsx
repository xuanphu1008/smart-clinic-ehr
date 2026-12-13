"use client";

import { ConfirmDialog } from "@/components/confirm-dialog";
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

export function DeleteRecordButton({ kind, profileId, recordId, name }: Props) {
  const { label, action } = KINDS[kind];

  return (
    <ConfirmDialog
      trigger={<Button variant="destructive">{label}</Button>}
      title={`${label}: ${name}?`}
      description="Mục này sẽ không còn hiện trong hồ sơ."
      action={action}
      fields={{ profileId, recordId }}
      submitLabel={label}
    />
  );
}
