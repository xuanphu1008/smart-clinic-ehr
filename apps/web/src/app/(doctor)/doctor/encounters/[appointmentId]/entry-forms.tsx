"use client";

import type { HealthEntryKind, Icd10Code } from "@smart-clinic/shared";
import { useActionState, useEffect, useRef, useState } from "react";
import { AllergyInputs, type AllergyValues } from "@/components/allergy-inputs";
import { BadInputFlag } from "@/components/bad-input-flag";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { FormFieldset } from "@/components/form-fieldset";
import { SearchPicker } from "@/components/search-picker";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFieldIds } from "@/components/use-field-ids";
import { keepOnFailure, keepTyped } from "@/lib/keep-on-failure";
import {
  type ConditionValues,
  deleteHealthEntryAction,
  recordAllergyAction,
  recordConditionAction,
  type SaveState,
  searchIcd10Action,
} from "./actions";
import { useReportUnsaved } from "./encounter-state";
import { describeCode, PickedCode } from "./picked-code";

export type FormProps = { appointmentId: string; onClose: () => void };

export function useEntryForm<V>(
  action: (previous: SaveState<V>, formData: FormData) => Promise<SaveState<V>>,
  empty: V,
  onClose: () => void,
) {
  return useActionState(
    keepOnFailure(async (previous: SaveState<V>, formData: FormData) => {
      const next = await action(previous, formData);
      if (next.saved) onClose();
      return next;
    }),
    { message: "", errors: {}, values: empty, saved: false },
  );
}

export function EntryShell({
  appointmentId,
  state,
  formAction,
  submitLabel,
  onClose,
  children,
}: FormProps & {
  state: { message: string };
  formAction: (formData: FormData) => void;
  submitLabel: string;
  children: React.ReactNode;
}) {
  const form = useRef<HTMLFormElement>(null);
  useReportUnsaved(submitLabel, true);

  useEffect(() => {
    form.current?.querySelector<HTMLElement>("select, input:not([type=hidden], :disabled)")?.focus();
  }, []);

  return (
    <form ref={form} action={formAction} onReset={keepTyped} noValidate className="max-w-xl">
      <FormFieldset state={state}>
        <input type="hidden" name="appointmentId" value={appointmentId} />
        <div role="alert" className="text-destructive empty:hidden">
          {state.message}
        </div>
        {children}
        <div className="flex flex-wrap gap-2">
          <SubmitButton variant="secondary">{submitLabel}</SubmitButton>
          <Button type="button" variant="outline" onClick={onClose}>
            Hủy
          </Button>
        </div>
      </FormFieldset>
    </form>
  );
}

function AllergyEntryForm({
  ingredients,
  ...props
}: FormProps & { ingredients: { id: string; name: string }[] }) {
  const [state, formAction] = useEntryForm<AllergyValues>(
    recordAllergyAction,
    { ingredientId: "", allergenText: "", reaction: "", severity: "" },
    props.onClose,
  );

  return (
    <EntryShell {...props} state={state} formAction={formAction} submitLabel="Lưu dị ứng">
      <AllergyInputs values={state.values} errors={state.errors} ingredients={ingredients} />
    </EntryShell>
  );
}

function ConditionEntryForm(props: FormProps) {
  const [state, formAction] = useEntryForm<ConditionValues>(
    recordConditionAction,
    { icd10Code: "", conditionText: "", onsetDate: "" },
    props.onClose,
  );
  const [code, setCode] = useState<Icd10Code | null>(null);
  const { fieldId, errorProps, errorText } = useFieldIds<ConditionValues>(state.errors);

  function change(next: Icd10Code | null) {
    setCode(next);
    document.getElementById(fieldId("icd10Code"))?.focus();
  }

  return (
    <EntryShell {...props} state={state} formAction={formAction} submitLabel="Lưu bệnh nền">
      <Field>
        <Label htmlFor={fieldId("icd10Code")}>Mã bệnh</Label>
        <SearchPicker
          id={fieldId("icd10Code")}
          placeholder="Gõ mã hoặc tên bệnh"
          emptyText="Không có mã bệnh nào khớp."
          search={searchIcd10Action}
          describe={(match) => describeCode(match)}
          onPick={change}
        />
        {code && <PickedCode name="icd10Code" code={code} onRemove={() => change(null)} />}
        <p className="text-sm text-muted-foreground">
          Có mã thì khi kê đơn mới đối chiếu được thuốc với bệnh này.
        </p>
      </Field>
      <Field>
        <Label htmlFor={fieldId("conditionText")}>Tên bệnh (không bắt buộc khi đã chọn mã)</Label>
        <Input
          id={fieldId("conditionText")}
          name="conditionText"
          autoComplete="off"
          defaultValue={state.values.conditionText}
          {...errorProps("conditionText")}
        />
        {errorText("conditionText")}
      </Field>
      <Field>
        <Label htmlFor={fieldId("onsetDate")}>Ngày khởi phát (không bắt buộc)</Label>
        <Input
          id={fieldId("onsetDate")}
          name="onsetDate"
          type="date"
          defaultValue={state.values.onsetDate}
          {...errorProps("onsetDate")}
        />
        <BadInputFlag name="onsetDate" />
        {errorText("onsetDate")}
      </Field>
    </EntryShell>
  );
}

export function AddEntry({
  label,
  name,
  children,
}: {
  label: string;
  name?: string;
  children: (onClose: () => void) => React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [returning, setReturning] = useState(false);

  if (open) {
    return children(() => {
      setReturning(true);
      setOpen(false);
    });
  }
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="w-fit"
      autoFocus={returning}
      aria-label={name && `${label} ${name}`}
      onClick={() => setOpen(true)}
    >
      {label}
    </Button>
  );
}

export function AddAllergy({
  appointmentId,
  ingredients,
}: {
  appointmentId: string;
  ingredients: { id: string; name: string }[];
}) {
  return (
    <AddEntry label="Thêm dị ứng">
      {(onClose) => <AllergyEntryForm appointmentId={appointmentId} ingredients={ingredients} onClose={onClose} />}
    </AddEntry>
  );
}

export function AddCondition({ appointmentId }: { appointmentId: string }) {
  return (
    <AddEntry label="Thêm bệnh nền">
      {(onClose) => <ConditionEntryForm appointmentId={appointmentId} onClose={onClose} />}
    </AddEntry>
  );
}

export function DeleteEntryButton({
  appointmentId,
  kind,
  entryId,
  name,
}: {
  appointmentId: string;
  kind: HealthEntryKind;
  entryId: string;
  name: string;
}) {
  const label = `Xóa ${kind === "ALLERGY" ? "dị ứng" : "bệnh nền"} ${name}`;

  return (
    <ConfirmDialog
      trigger={
        <Button variant="outline" size="sm" aria-label={label}>
          Xóa
        </Button>
      }
      title={`${label}?`}
      description="Chỉ xóa khi bạn ghi nhầm. Mục này sẽ không còn trong hồ sơ của người bệnh."
      action={deleteHealthEntryAction}
      fields={{ appointmentId, kind, entryId }}
      submitLabel="Xóa"
    />
  );
}
