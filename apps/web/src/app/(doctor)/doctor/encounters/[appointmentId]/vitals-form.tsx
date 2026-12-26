"use client";

import { bodyMassIndex, formatDecimal } from "@smart-clinic/shared";
import { useActionState } from "react";
import { FormFieldset } from "@/components/form-fieldset";
import { FreshOnVisit } from "@/components/fresh-on-visit";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFieldIds } from "@/components/use-field-ids";
import { keepOnFailure, keepTyped } from "@/lib/keep-on-failure";
import { saveVitalSignsAction, type VitalValues } from "./actions";
import { SaveBar, useUnsaved } from "./save-bar";
import { VITAL_FIELDS } from "@/lib/vital-fields";

type Props = { appointmentId: string; initial: VitalValues };

export function VitalsForm(props: Props) {
  return (
    <FreshOnVisit>
      <VitalsFields {...props} />
    </FreshOnVisit>
  );
}

function VitalsFields({ appointmentId, initial }: Props) {
  const [state, formAction] = useActionState(keepOnFailure(saveVitalSignsAction), {
    message: "",
    errors: {},
    values: initial,
    saved: false,
  });
  const { fieldId, errorProps, errorText } = useFieldIds<VitalValues>(state.errors);
  const { unsaved, markEdited } = useUnsaved(state);
  const [weight, height] = [state.values.weightKg, state.values.heightCm].map((value) =>
    Number(value.trim().replace(",", ".")),
  );

  return (
    <form action={formAction} onReset={keepTyped} onChange={markEdited} noValidate>
      <FormFieldset state={state}>
        <input type="hidden" name="appointmentId" value={appointmentId} />
        <div role="alert" className="text-destructive empty:hidden">
          {state.message}
        </div>
        <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {VITAL_FIELDS.map(({ name, label, decimal }) => (
            <Field key={name}>
              <Label htmlFor={fieldId(name)}>{label}</Label>
              <Input
                id={fieldId(name)}
                name={name}
                inputMode={decimal ? "decimal" : "numeric"}
                autoComplete="off"
                defaultValue={state.values[name]}
                {...errorProps(name)}
              />
              {errorText(name)}
            </Field>
          ))}
        </div>
        {!unsaved && weight > 0 && height > 0 && (
          <p>
            BMI: <span className="font-semibold">{formatDecimal(bodyMassIndex(weight, height))}</span>
          </p>
        )}
        <SaveBar label="Lưu sinh hiệu" unsaved={unsaved} saved={state.saved} />
      </FormFieldset>
    </form>
  );
}
