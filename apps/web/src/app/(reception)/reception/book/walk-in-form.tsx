"use client";

import { useActionState } from "react";
import { GENDER_LABELS } from "@smart-clinic/shared";
import { FormFieldset } from "@/components/form-fieldset";
import { FreshOnVisit } from "@/components/fresh-on-visit";
import { SubmitButton } from "@/components/submit-button";
import { useFieldIds } from "@/components/use-field-ids";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { createWalkInProfileAction, type WalkInValues } from "./actions";

export function WalkInForm() {
  return (
    <FreshOnVisit>
      <WalkInFields />
    </FreshOnVisit>
  );
}

function WalkInFields() {
  const [state, formAction] = useActionState(createWalkInProfileAction, {
    message: "",
    errors: {},
    values: { fullName: "", dateOfBirth: "", gender: "", phone: "", insuranceNumber: "" },
  });
  const { values, errors } = state;
  const { fieldId, errorProps, errorText } = useFieldIds<WalkInValues>(errors);

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4 rounded-xl border bg-card p-4 sm:p-6">
      <FormFieldset state={state}>
        <h2 className="text-xl font-semibold">Tạo hồ sơ vãng lai</h2>
        <div role="alert" className="text-sm text-destructive">
          {state.message}
        </div>
        <Field>
          <Label htmlFor={fieldId("fullName")}>Họ và tên</Label>
          <Input
            id={fieldId("fullName")}
            name="fullName"
            autoComplete="off"
            required
            defaultValue={values.fullName}
            {...errorProps("fullName")}
          />
          {errorText("fullName")}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <Label htmlFor={fieldId("dateOfBirth")}>Ngày sinh</Label>
            <Input
              id={fieldId("dateOfBirth")}
              name="dateOfBirth"
              type="date"
              required
              defaultValue={values.dateOfBirth}
              {...errorProps("dateOfBirth")}
            />
            {errorText("dateOfBirth")}
          </Field>
          <Field>
            <Label htmlFor={fieldId("gender")}>Giới tính</Label>
            <NativeSelect
              key={values.gender}
              id={fieldId("gender")}
              name="gender"
              required
              defaultValue={values.gender}
              className="w-full"
              {...errorProps("gender")}
            >
              <NativeSelectOption value="">Chọn giới tính</NativeSelectOption>
              {(["FEMALE", "MALE", "OTHER"] as const).map((value) => (
                <NativeSelectOption key={value} value={value}>
                  {GENDER_LABELS[value]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            {errorText("gender")}
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <Label htmlFor={fieldId("phone")}>Số điện thoại</Label>
            <Input
              id={fieldId("phone")}
              name="phone"
              type="tel"
              autoComplete="off"
              required
              defaultValue={values.phone}
              {...errorProps("phone")}
            />
            {errorText("phone")}
          </Field>
          <Field>
            <Label htmlFor={fieldId("insuranceNumber")}>Số thẻ BHYT (không bắt buộc)</Label>
            <Input
              id={fieldId("insuranceNumber")}
              name="insuranceNumber"
              autoComplete="off"
              defaultValue={values.insuranceNumber}
              {...errorProps("insuranceNumber")}
            />
            {errorText("insuranceNumber")}
          </Field>
        </div>
        <div>
          <SubmitButton size="lg" variant="secondary">Tạo hồ sơ và đặt lịch</SubmitButton>
        </div>
      </FormFieldset>
    </form>
  );
}
