"use client";

import { bodyMassIndex, formatDecimal } from "@smart-clinic/shared";
import { useActionState } from "react";
import { FormFieldset } from "@/components/form-fieldset";
import { FreshOnVisit } from "@/components/fresh-on-visit";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFieldIds } from "@/components/use-field-ids";
import { saveVitalSignsAction, type VitalValues } from "./actions";
import { SaveBar, useUnsaved } from "./save-bar";

const FIELDS: { name: keyof VitalValues; label: string; decimal?: boolean }[] = [
  { name: "pulse", label: "Mạch (lần/phút)" },
  { name: "systolic", label: "Huyết áp tâm thu (mmHg)" },
  { name: "diastolic", label: "Huyết áp tâm trương (mmHg)" },
  { name: "temperature", label: "Nhiệt độ (°C)", decimal: true },
  { name: "respiratoryRate", label: "Nhịp thở (lần/phút)" },
  { name: "spo2", label: "SpO2 (%)" },
  { name: "weightKg", label: "Cân nặng (kg)", decimal: true },
  { name: "heightCm", label: "Chiều cao (cm)", decimal: true },
];

type Props = { appointmentId: string; initial: VitalValues };

export function VitalsForm(props: Props) {
  return (
    <FreshOnVisit>
      <VitalsFields {...props} />
    </FreshOnVisit>
  );
}

function VitalsFields({ appointmentId, initial }: Props) {
  const [state, formAction] = useActionState(saveVitalSignsAction, {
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
    <form action={formAction} onChange={markEdited} noValidate>
      <FormFieldset state={state}>
        <input type="hidden" name="appointmentId" value={appointmentId} />
        <div role="alert" className="text-destructive empty:hidden">
          {state.message}
        </div>
        <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FIELDS.map(({ name, label, decimal }) => (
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
