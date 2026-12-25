"use client";

import type { Prescription } from "@smart-clinic/shared";
import { useId, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cancelPrescriptionAction, issuePrescriptionAction } from "./actions";
import { useReportUnsaved } from "./encounter-state";
import { AddEntry } from "./entry-forms";
import { PrescriptionFields } from "./prescription-form";
import { hasHighWarning } from "./prescription-safety";

const TELL_PATIENT = "Hệ thống chưa gửi được thông báo, hãy báo trực tiếp cho người bệnh.";
const PATIENT_SEES = "Người bệnh xem được lý do này.";

const SIGN_NEW = "Ký đơn mới";

type Props = { appointmentId: string; prescription: Prescription | null; healthKey: string };

function IssueForm({ appointmentId, prescription, healthKey, onClose }: Props & { onClose: () => void }) {
  const [overrideReason, setOverrideReason] = useState("");
  useReportUnsaved(SIGN_NEW, true);

  return (
    <PrescriptionFields
      appointmentId={appointmentId}
      initial={prescription?.items ?? []}
      healthKey={healthKey}
      save={async (previous, items, formData, safety) => {
        const next = await issuePrescriptionAction(previous, {
          appointmentId,
          prescriptionId: prescription?.id ?? null,
          items,
          reason: String(formData.get("reason") ?? ""),
          overrideReason: String(formData.get("overrideReason") ?? ""),
          highSignature: safety?.high_signature ?? "",
        });
        if (next.saved) onClose();
        return next;
      }}
      footer={({ safety, empty, ids: { fieldId, errorProps, errorText } }) => {
        const reasonField = (
          name: "reason" | "overrideReason",
          label: string,
          control?: Pick<React.ComponentProps<typeof Textarea>, "value" | "onChange">,
        ) => (
          <Field className="max-w-xl">
            <Label htmlFor={fieldId(name)}>{label}</Label>
            <Textarea id={fieldId(name)} name={name} maxLength={500} required {...control} {...errorProps(name)} />
            {errorText(name)}
          </Field>
        );
        return (
          <>
            {hasHighWarning(safety) &&
              reasonField("overrideReason", "Lý do vẫn kê khi có cảnh báo mức cao", {
                value: overrideReason,
                onChange: (event) => setOverrideReason(event.target.value),
              })}
            {prescription && (
              <>
                {reasonField("reason", "Lý do thay đơn")}
                <p className="text-sm text-muted-foreground">{PATIENT_SEES}</p>
              </>
            )}
            <p>
              {prescription && "Ký xong, đơn cũ hết hiệu lực. "}
              {TELL_PATIENT}
            </p>
            <div className="flex flex-wrap gap-3">
              <SubmitButton disabled={empty || !safety}>{SIGN_NEW}</SubmitButton>
              <Button type="button" variant="outline" onClick={onClose}>
                Đóng
              </Button>
            </div>
          </>
        );
      }}
    />
  );
}

export function PrescriptionChanges(props: Props) {
  const { appointmentId, prescription } = props;
  const reasonId = useId();

  return (
    <div className="flex flex-wrap gap-3 [&>form]:w-full">
      <AddEntry label={prescription ? "Thay đơn" : "Kê đơn"}>
        {(onClose) => <IssueForm {...props} onClose={onClose} />}
      </AddEntry>
      {prescription && (
        <ConfirmDialog
          trigger={
            <Button variant="outline" size="sm" className="w-fit">
              Hủy đơn
            </Button>
          }
          title={`Hủy đơn ${prescription.prescription_code}?`}
          description={`Đơn hết hiệu lực, các lần nhắc uống thuốc còn lại bị hủy. ${TELL_PATIENT} ${PATIENT_SEES}`}
          action={cancelPrescriptionAction}
          fields={{ appointmentId, prescriptionId: prescription.id }}
          submitLabel="Hủy đơn"
        >
          <Field>
            <Label htmlFor={reasonId}>Lý do hủy</Label>
            <Input id={reasonId} name="reason" autoComplete="off" maxLength={500} required />
          </Field>
        </ConfirmDialog>
      )}
    </div>
  );
}
