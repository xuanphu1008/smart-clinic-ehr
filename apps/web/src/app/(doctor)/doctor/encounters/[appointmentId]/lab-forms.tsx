"use client";

import { formatDecimal, LAB_FILE_TYPES, labFileError, type LabOrder, type LabTest } from "@smart-clinic/shared";
import { useId, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFieldIds } from "@/components/use-field-ids";
import { INVALID } from "@/lib/form";
import { cancelLabOrderAction, orderLabTestsAction, recordLabResultAction } from "./actions";
import { AddEntry, EntryShell, type FormProps, useEntryForm } from "./entry-forms";
import { type LabValues, labValues } from "./lab-values";

function LabOrderForm({ tests, pendingIds, ...props }: FormProps & { tests: LabTest[]; pendingIds: string[] }) {
  const [state, formAction] = useEntryForm(orderLabTestsAction, { labTestIds: [] as string[] }, props.onClose);
  const { fieldId } = useFieldIds(state.errors);

  return (
    <EntryShell {...props} state={state} formAction={formAction} submitLabel="Gửi chỉ định">
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="mb-1 font-medium">Chọn dịch vụ</legend>
        <ul className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
          {tests.map((test) => {
            const pending = pendingIds.includes(test.id);
            return (
              <li key={test.id} className="flex min-h-12 items-center gap-3 py-1">
                <input
                  id={fieldId(test.id)}
                  name="labTestIds"
                  value={test.id}
                  type="checkbox"
                  className="size-5 shrink-0 accent-primary"
                  disabled={pending}
                  defaultChecked={state.values.labTestIds.includes(test.id)}
                />
                <label htmlFor={fieldId(test.id)} className="flex min-w-0 flex-col [overflow-wrap:anywhere]">
                  {test.name}
                  <span className="text-sm text-muted-foreground">
                    {pending ? "Đã chỉ định, đang chờ kết quả" : test.specimen}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </fieldset>
      <p className="text-sm text-muted-foreground">Gửi xong, lịch khám chuyển sang trạng thái đang xét nghiệm.</p>
    </EntryShell>
  );
}

export function OrderLabTests({
  appointmentId,
  tests,
  pendingIds,
}: {
  appointmentId: string;
  tests: LabTest[];
  pendingIds: string[];
}) {
  return (
    <AddEntry label="Thêm chỉ định">
      {(onClose) => (
        <LabOrderForm appointmentId={appointmentId} tests={tests} pendingIds={pendingIds} onClose={onClose} />
      )}
    </AddEntry>
  );
}

const shown = (value: number | string | null) => (typeof value === "number" ? formatDecimal(value) : (value ?? ""));

function initialValues({ metrics }: LabOrder, rows: LabOrder["metrics_template"]): LabValues {
  const values: LabValues = { removeFile: "" };
  for (const row of rows) {
    const saved = metrics.find(({ code }) => code === row.code);
    const { ref_low, ref_high } = saved ?? row;
    values[`value:${row.code}`] = shown(saved?.value ?? null);
    values[`refLow:${row.code}`] = shown(ref_low);
    values[`refHigh:${row.code}`] = shown(ref_high);
  }
  return values;
}

function LabResultForm({ order, profileId, ...props }: FormProps & { order: LabOrder; profileId: string }) {
  const rows = [
    ...order.metrics_template,
    ...order.metrics.filter(({ code }) => !order.metrics_template.some((row) => row.code === code)),
  ];
  const [file, setFile] = useState<File | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [state, formAction] = useEntryForm<LabValues>(
    async (previous, formData) => {
      const error = file && labFileError(file);
      if (error) return { message: INVALID, errors: { file: error }, values: labValues(formData), saved: false };
      if (file) formData.set("file", file);
      return recordLabResultAction(previous, formData);
    },
    initialValues(order, rows),
    props.onClose,
  );
  const { fieldId, errorProps, errorText } = useFieldIds<LabValues>(state.errors);

  const input = (name: string, label: React.ReactNode, className?: string) => (
    <Field className={className}>
      <Label htmlFor={fieldId(name)}>{label}</Label>
      <Input
        id={fieldId(name)}
        name={name}
        autoComplete="off"
        defaultValue={state.values[name]}
        {...errorProps(name)}
      />
      {errorText(name)}
    </Field>
  );

  return (
    <EntryShell {...props} state={state} formAction={formAction} submitLabel="Lưu kết quả">
      <input type="hidden" name="orderId" value={order.id} />
      <input type="hidden" name="profileId" value={profileId} />
      <input type="hidden" name="attachmentPath" value={order.attachment_path ?? ""} />
      <input type="hidden" name="performedAt" value={order.performed_at ?? ""} />
      {rows.map(({ code, name, unit, ref_low, ref_high }) => (
        <div key={code} className="grid grid-cols-2 items-start gap-3 sm:grid-cols-[2fr_1fr_1fr]">
          <input type="hidden" name="code" value={code} />
          <input type="hidden" name={`name:${code}`} value={name} />
          <input type="hidden" name={`unit:${code}`} value={unit ?? ""} />
          {ref_low === null && ref_high === null ? (
            input(`value:${code}`, unit ? `${name} (${unit})` : name, "col-span-full")
          ) : (
            <>
              {input(`value:${code}`, unit ? `${name} (${unit})` : name, "col-span-full sm:col-span-1")}
              {input(`refLow:${code}`, <span>Cận dưới<span className="sr-only"> của {name}</span></span>)}
              {input(`refHigh:${code}`, <span>Cận trên<span className="sr-only"> của {name}</span></span>)}
            </>
          )}
        </div>
      ))}
      <Field>
        <Label htmlFor={fieldId("file")}>Tệp kết quả (không bắt buộc)</Label>
        <input
          ref={fileInput}
          id={fieldId("file")}
          type="file"
          accept={LAB_FILE_TYPES.join(",")}
          className="min-h-12 text-sm file:mr-3 file:h-12 file:rounded-full file:border file:border-input file:bg-card file:px-4 file:font-semibold file:text-foreground"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          {...errorProps("file")}
        />
        {errorText("file")}
        {file && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="min-w-0 [overflow-wrap:anywhere]">Sẽ tải lên: {file.name}</span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setFile(null);
                if (fileInput.current) fileInput.current.value = "";
                fileInput.current?.focus();
              }}
            >
              Bỏ chọn tệp
            </Button>
          </div>
        )}
        <p className="text-sm text-muted-foreground">
          PDF, JPG hoặc PNG, tối đa 10 MB.
          {order.attachment_path && " Chọn tệp mới sẽ thay tệp đang có."}
        </p>
      </Field>
      {order.attachment_path && !file && (
        <label className="flex min-h-10 w-fit items-center gap-3">
          <input
            name="removeFile"
            type="checkbox"
            className="size-5 accent-primary"
            defaultChecked={state.values.removeFile === "on"}
          />
          Gỡ tệp đang có
        </label>
      )}
    </EntryShell>
  );
}

export function RecordLabResult({
  appointmentId,
  profileId,
  order,
}: {
  appointmentId: string;
  profileId: string;
  order: LabOrder;
}) {
  return (
    <AddEntry label={order.status === "ORDERED" ? "Nhập kết quả" : "Sửa kết quả"} name={order.test_name}>
      {(onClose) => (
        <LabResultForm appointmentId={appointmentId} profileId={profileId} order={order} onClose={onClose} />
      )}
    </AddEntry>
  );
}

export function CancelLabOrder({ appointmentId, order }: { appointmentId: string; order: LabOrder }) {
  const reasonId = useId();

  return (
    <ConfirmDialog
      trigger={
        <Button variant="outline" size="sm" aria-label={`Hủy chỉ định ${order.test_name}`}>
          Hủy chỉ định
        </Button>
      }
      title={`Hủy chỉ định ${order.test_name}?`}
      description="Chỉ định vẫn nằm trong bệnh án, kèm lý do hủy. Người bệnh xem được lý do này."
      action={cancelLabOrderAction}
      fields={{ appointmentId, orderId: order.id }}
      submitLabel="Hủy chỉ định"
    >
      <Field>
        <Label htmlFor={reasonId}>Lý do hủy</Label>
        <Input id={reasonId} name="reason" autoComplete="off" maxLength={500} required />
      </Field>
    </ConfirmDialog>
  );
}
