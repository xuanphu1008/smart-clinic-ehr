"use client";

import type { Icd10Code } from "@smart-clinic/shared";
import { useActionState, useState } from "react";
import { BadInputFlag } from "@/components/bad-input-flag";
import { FormFieldset } from "@/components/form-fieldset";
import { FreshOnVisit } from "@/components/fresh-on-visit";
import { SearchPicker } from "@/components/search-picker";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useFieldIds } from "@/components/use-field-ids";
import { keepOnFailure, keepTyped } from "@/lib/keep-on-failure";
import { type DiagnosisValues, saveDiagnosisAction, type SaveState, searchIcd10Action } from "./actions";
import { useEncounterState } from "./encounter-state";
import { describeCode, PickedCode } from "./picked-code";
import { SaveBar, useUnsaved } from "./save-bar";

type Props = {
  appointmentId: string;
  visitDate: string;
  initial: Omit<DiagnosisValues, "icd10Code" | "secondaryIcd10Codes">;
  initialPrimary: Icd10Code | null;
  initialSecondary: Icd10Code[];
};

const NO_CODE = "Không có mã bệnh nào khớp.";

export function DiagnosisForm(props: Props) {
  return (
    <FreshOnVisit>
      <DiagnosisFields {...props} />
    </FreshOnVisit>
  );
}

function DiagnosisFields({ appointmentId, visitDate, initial, initialPrimary, initialSecondary }: Props) {
  const { refreshSafety } = useEncounterState();
  const [state, formAction] = useActionState(
    keepOnFailure(async (previous: SaveState<DiagnosisValues>, formData: FormData) => {
      const next = await saveDiagnosisAction(previous, formData);
      if (next.saved) refreshSafety();
      return next;
    }),
    { message: "", errors: {}, values: { ...initial, icd10Code: "", secondaryIcd10Codes: [] }, saved: false },
  );
  const [primary, setPrimary] = useState(initialPrimary);
  const [secondary, setSecondary] = useState(initialSecondary);
  const { values } = state;
  const { fieldId, errorProps, errorText } = useFieldIds<DiagnosisValues>(state.errors);
  const { unsaved, markEdited } = useUnsaved(state);

  function changeCodes(change: () => void, focusOn: string) {
    change();
    markEdited();
    document.getElementById(fieldId(focusOn))?.focus();
  }

  const note = (name: "subjectiveSymptoms" | "objectiveFindings" | "diagnosisText" | "doctorAdvice", label: string) => (
    <Field>
      <Label htmlFor={fieldId(name)}>{label}</Label>
      <Textarea id={fieldId(name)} name={name} defaultValue={values[name]} {...errorProps(name)} />
      {errorText(name)}
    </Field>
  );

  return (
    <form action={formAction} onReset={keepTyped} onChange={markEdited} noValidate>
      <FormFieldset state={state}>
        <input type="hidden" name="appointmentId" value={appointmentId} />
        <div role="alert" className="text-destructive empty:hidden">
          {state.message}
        </div>
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          {note("subjectiveSymptoms", "Triệu chứng cơ năng (người bệnh kể)")}
          {note("objectiveFindings", "Triệu chứng thực thể (bác sĩ khám)")}
          <Field>
            <Label htmlFor={fieldId("icd10Code")}>Chẩn đoán chính</Label>
            <SearchPicker
              id={fieldId("icd10Code")}
              placeholder="Gõ mã hoặc tên bệnh"
              emptyText={NO_CODE}
              search={searchIcd10Action}
              describe={(match) =>
                describeCode(
                  match,
                  !match.allow_primary_diagnosis
                    ? "Không dùng làm bệnh chính"
                    : secondary.some(({ code }) => code === match.code)
                      ? "Đã chọn làm bệnh kèm theo"
                      : undefined,
                )
              }
              onPick={(match) => changeCodes(() => setPrimary(match), "icd10Code")}
            />
            {primary && (
              <PickedCode
                name="icd10Code"
                code={primary}
                onRemove={() => changeCodes(() => setPrimary(null), "icd10Code")}
              />
            )}
            {errorText("icd10Code")}
          </Field>
          <Field>
            <Label htmlFor={fieldId("secondaryIcd10Codes")}>Bệnh kèm theo (không bắt buộc)</Label>
            <SearchPicker
              id={fieldId("secondaryIcd10Codes")}
              placeholder="Gõ mã hoặc tên bệnh"
              emptyText={NO_CODE}
              search={searchIcd10Action}
              describe={(match) =>
                describeCode(
                  match,
                  primary?.code === match.code
                    ? "Đã chọn làm chẩn đoán chính"
                    : secondary.some(({ code }) => code === match.code)
                      ? "Đã chọn"
                      : undefined,
                )
              }
              onPick={(match) => changeCodes(() => setSecondary([...secondary, match]), "secondaryIcd10Codes")}
            />
            {secondary.map((item) => (
              <PickedCode
                key={item.code}
                name="secondaryIcd10Codes"
                code={item}
                onRemove={() =>
                  changeCodes(
                    () => setSecondary(secondary.filter(({ code }) => code !== item.code)),
                    "secondaryIcd10Codes",
                  )
                }
              />
            ))}
            {errorText("secondaryIcd10Codes")}
          </Field>
          {note("diagnosisText", "Diễn giải chẩn đoán (không bắt buộc)")}
          {note("doctorAdvice", "Lời dặn (không bắt buộc)")}
          <Field>
            <Label htmlFor={fieldId("reExamDate")}>Ngày tái khám (không bắt buộc)</Label>
            <Input
              id={fieldId("reExamDate")}
              name="reExamDate"
              type="date"
              min={visitDate}
              defaultValue={values.reExamDate}
              {...errorProps("reExamDate")}
            />
            <BadInputFlag name="reExamDate" />
            {errorText("reExamDate")}
          </Field>
        </div>
        <SaveBar label="Lưu chẩn đoán" unsaved={unsaved} saved={state.saved} />
      </FormFieldset>
    </form>
  );
}
