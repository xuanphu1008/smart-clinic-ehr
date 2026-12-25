"use client";

import Link from "next/link";
import { useActionState } from "react";
import { BLOOD_TYPE_LABELS, SEVERITY_LABELS } from "@smart-clinic/shared";
import { BadInputFlag } from "@/components/bad-input-flag";
import { FormFieldset } from "@/components/form-fieldset";
import { FreshOnVisit } from "@/components/fresh-on-visit";
import { SubmitButton } from "@/components/submit-button";
import { useFieldIds } from "@/components/use-field-ids";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import {
  saveAllergyAction,
  saveConditionAction,
  saveHealthInfoAction,
  type AllergyValues,
  type ConditionValues,
  type HealthValues,
} from "./health-actions";

function Actions({ cancelHref }: { cancelHref: string }) {
  return (
    <div className="flex gap-2">
      <SubmitButton size="lg">Lưu</SubmitButton>
      <Button asChild variant="outline" size="lg">
        <Link href={cancelHref}>Hủy</Link>
      </Button>
    </div>
  );
}

type FormProps<V> = {
  initial: V;
  profileId: string;
  cancelHref: string;
};

export function HealthInfoForm(props: FormProps<HealthValues>) {
  return (
    <FreshOnVisit>
      <HealthInfoFields {...props} />
    </FreshOnVisit>
  );
}

function HealthInfoFields({
  initial,
  profileId,
  cancelHref,
}: FormProps<HealthValues>) {
  const [state, formAction] = useActionState(saveHealthInfoAction, {
    message: "",
    errors: {},
    values: initial,
  });
  const { values } = state;
  const { fieldId, errorProps, errorText } = useFieldIds<HealthValues>(
    state.errors,
  );

  return (
    <form action={formAction} noValidate>
      <FormFieldset state={state}>
        <input type="hidden" name="profileId" value={profileId} />
        <div role="alert" className="text-destructive">
          {state.message}
        </div>
        <Field>
          <Label htmlFor={fieldId("bloodType")}>Nhóm máu</Label>
          <NativeSelect
            key={values.bloodType}
            id={fieldId("bloodType")}
            name="bloodType"
            defaultValue={values.bloodType}
            className="w-full"
            {...errorProps("bloodType")}
          >
            {Object.entries(BLOOD_TYPE_LABELS).map(([value, label]) => (
              <NativeSelectOption key={value} value={value}>
                {label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          {errorText("bloodType")}
        </Field>
        <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
          <Field>
            <Label htmlFor={fieldId("heightCm")}>Chiều cao (cm)</Label>
            <Input
              id={fieldId("heightCm")}
              name="heightCm"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              defaultValue={values.heightCm}
              {...errorProps("heightCm")}
            />
            {errorText("heightCm")}
          </Field>
          <Field>
            <Label htmlFor={fieldId("weightKg")}>Cân nặng (kg)</Label>
            <Input
              id={fieldId("weightKg")}
              name="weightKg"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              defaultValue={values.weightKg}
              {...errorProps("weightKg")}
            />
            {errorText("weightKg")}
          </Field>
        </div>
        <Actions cancelHref={cancelHref} />
      </FormFieldset>
    </form>
  );
}

type AllergyFormProps = FormProps<AllergyValues> & {
  ingredients: { id: string; name: string }[];
  recordId?: string;
};

export function AllergyForm(props: AllergyFormProps) {
  return (
    <FreshOnVisit>
      <AllergyFields {...props} />
    </FreshOnVisit>
  );
}

function AllergyFields({
  initial,
  profileId,
  recordId,
  ingredients,
  cancelHref,
}: AllergyFormProps) {
  const [state, formAction] = useActionState(saveAllergyAction, {
    message: "",
    errors: {},
    values: initial,
  });
  const { values } = state;
  const { fieldId, errorProps, errorText } = useFieldIds<AllergyValues>(
    state.errors,
  );

  return (
    <form action={formAction} noValidate>
      <FormFieldset state={state}>
        <input type="hidden" name="profileId" value={profileId} />
        {recordId && <input type="hidden" name="recordId" value={recordId} />}
        <div role="alert" className="text-destructive">
          {state.message}
        </div>
        <Field>
          <Label htmlFor={fieldId("ingredientId")}>Hoạt chất</Label>
          <NativeSelect
            key={values.ingredientId}
            id={fieldId("ingredientId")}
            name="ingredientId"
            defaultValue={values.ingredientId}
            className="w-full"
            {...errorProps("ingredientId")}
          >
            <NativeSelectOption value="">
              Không có trong danh sách
            </NativeSelectOption>
            {ingredients.map(({ id, name }) => (
              <NativeSelectOption key={id} value={id}>
                {name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          {errorText("ingredientId")}
        </Field>
        <Field>
          <Label htmlFor={fieldId("allergenText")}>Mô tả</Label>
          <Input
            id={fieldId("allergenText")}
            name="allergenText"
            autoComplete="off"
            defaultValue={values.allergenText}
            {...errorProps("allergenText")}
          />
          {errorText("allergenText")}
        </Field>
        <Field>
          <Label htmlFor={fieldId("reaction")}>Phản ứng (không bắt buộc)</Label>
          <Input
            id={fieldId("reaction")}
            name="reaction"
            autoComplete="off"
            defaultValue={values.reaction}
            {...errorProps("reaction")}
          />
          {errorText("reaction")}
        </Field>
        <Field>
          <Label htmlFor={fieldId("severity")}>Mức độ</Label>
          <NativeSelect
            key={values.severity}
            id={fieldId("severity")}
            name="severity"
            defaultValue={values.severity}
            className="w-full"
            {...errorProps("severity")}
          >
            <NativeSelectOption value="">Chưa rõ</NativeSelectOption>
            {Object.entries(SEVERITY_LABELS).map(([value, label]) => (
              <NativeSelectOption key={value} value={value}>
                {label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          {errorText("severity")}
        </Field>
        <Actions cancelHref={cancelHref} />
      </FormFieldset>
    </form>
  );
}

type ConditionFormProps = FormProps<ConditionValues> & {
  recordId?: string;
  icd10Code?: string | null;
};

export function ConditionForm(props: ConditionFormProps) {
  return (
    <FreshOnVisit>
      <ConditionFields {...props} />
    </FreshOnVisit>
  );
}

function ConditionFields({
  initial,
  profileId,
  recordId,
  icd10Code,
  cancelHref,
}: ConditionFormProps) {
  const [state, formAction] = useActionState(saveConditionAction, {
    message: "",
    errors: {},
    values: initial,
  });
  const { values } = state;
  const { fieldId, errorProps, errorText } = useFieldIds<ConditionValues>(
    state.errors,
  );

  return (
    <form action={formAction} noValidate>
      <FormFieldset state={state}>
        <input type="hidden" name="profileId" value={profileId} />
        {recordId && <input type="hidden" name="recordId" value={recordId} />}
        {icd10Code && (
          <>
            <input type="hidden" name="icd10Code" value={icd10Code} />
            <input
              type="hidden"
              name="originalText"
              value={initial.conditionText}
            />
          </>
        )}
        <div role="alert" className="text-destructive">
          {state.message}
        </div>
        <Field>
          <Label htmlFor={fieldId("conditionText")}>Tên bệnh</Label>
          <Input
            id={fieldId("conditionText")}
            name="conditionText"
            autoComplete="off"
            required
            defaultValue={values.conditionText}
            {...errorProps("conditionText")}
          />
          {errorText("conditionText")}
        </Field>
        <Field>
          <Label htmlFor={fieldId("onsetDate")}>
            Ngày khởi phát (không bắt buộc)
          </Label>
          <Input
            id={fieldId("onsetDate")}
            name="onsetDate"
            type="date"
            defaultValue={values.onsetDate}
            {...errorProps("onsetDate")}
          />
          <BadInputFlag name="onsetDate" />
          {errorText("onsetDate")}
        </Field>
        <Actions cancelHref={cancelHref} />
      </FormFieldset>
    </form>
  );
}
