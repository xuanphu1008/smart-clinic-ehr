"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  GENDER_LABELS,
  RELATIONSHIP_LABELS,
} from "@smart-clinic/shared";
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
  createProfileAction,
  updateProfileAction,
  type ProfileValues,
} from "./actions";

export function ProfileForm(props: ProfileFormProps) {
  return (
    <FreshOnVisit>
      <ProfileFormFields {...props} />
    </FreshOnVisit>
  );
}

type ProfileFormProps = {
  initial: ProfileValues;
  profileId?: string;
  isSelf: boolean;
  cancelHref: string;
};

function ProfileFormFields({
  initial,
  profileId,
  isSelf,
  cancelHref,
}: ProfileFormProps) {
  const [state, formAction] = useActionState(
    profileId ? updateProfileAction : createProfileAction,
    { message: "", errors: {}, values: initial },
  );
  const { errors, values } = state;

  const { fieldId, errorProps, errorText } = useFieldIds<ProfileValues>(errors);

  return (
    <form action={formAction} noValidate>
      <FormFieldset state={state}>
        {profileId && <input type="hidden" name="profileId" value={profileId} />}
        <div role="alert" className="text-destructive">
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
        <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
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
        {!isSelf && (
          <Field>
            <Label htmlFor={fieldId("relationship")}>Quan hệ</Label>
            <NativeSelect
              key={values.relationship}
              id={fieldId("relationship")}
              name="relationship"
              required
              defaultValue={values.relationship}
              className="w-full"
              {...errorProps("relationship")}
            >
              <NativeSelectOption value="">Chọn quan hệ</NativeSelectOption>
              {(["child", "parent", "spouse", "other"] as const).map((value) => (
                <NativeSelectOption key={value} value={value}>
                  {RELATIONSHIP_LABELS[value]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            {errorText("relationship")}
          </Field>
        )}
        <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
          <Field>
            <Label htmlFor={fieldId("phone")}>Số điện thoại (không bắt buộc)</Label>
            <Input
              id={fieldId("phone")}
              name="phone"
              type="tel"
              autoComplete="off"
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
        <div className="flex gap-2">
          <SubmitButton size="lg">Lưu</SubmitButton>
          <Button asChild variant="outline" size="lg">
            <Link href={cancelHref}>Hủy</Link>
          </Button>
        </div>
      </FormFieldset>
    </form>
  );
}
