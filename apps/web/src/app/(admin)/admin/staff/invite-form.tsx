"use client";

import { useActionState } from "react";
import { FormFieldset } from "@/components/form-fieldset";
import { FreshOnVisit } from "@/components/fresh-on-visit";
import { SubmitButton } from "@/components/submit-button";
import { useFieldIds } from "@/components/use-field-ids";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { inviteStaffAction, type StaffInviteValues } from "./actions";

const ROLE_OPTIONS: { value: string; label: string }[] = [
  { value: "receptionist", label: "Lễ tân" },
  { value: "doctor", label: "Bác sĩ" },
  { value: "admin", label: "Quản trị viên" },
];

export function InviteStaffForm() {
  return (
    <FreshOnVisit>
      <InviteStaffFields />
    </FreshOnVisit>
  );
}

function InviteStaffFields() {
  const [state, formAction] = useActionState(inviteStaffAction, {
    message: "",
    errors: {},
    values: { email: "", role: "", fullName: "" },
    sentTo: "",
  });
  const { values } = state;
  const { fieldId, errorProps, errorText } = useFieldIds<StaffInviteValues>(state.errors);

  return (
    <form action={formAction} noValidate>
      <FormFieldset state={state}>
        <div role="alert" className="text-sm text-destructive">
          {state.message}
        </div>
        <div role="status" className="text-sm text-muted-foreground [overflow-wrap:anywhere]">
          {state.sentTo && `Đã mời ${state.sentTo}.`}
        </div>
        <Field>
          <Label htmlFor={fieldId("email")}>Email</Label>
          <Input
            id={fieldId("email")}
            name="email"
            type="email"
            autoComplete="off"
            required
            defaultValue={values.email}
            {...errorProps("email")}
          />
          {errorText("email")}
        </Field>
        <Field>
          <Label htmlFor={fieldId("role")}>Vai trò</Label>
          <NativeSelect
            key={values.role}
            id={fieldId("role")}
            name="role"
            required
            defaultValue={values.role}
            className="w-full"
            {...errorProps("role")}
          >
            <NativeSelectOption value="">Chọn vai trò</NativeSelectOption>
            {ROLE_OPTIONS.map((option) => (
              <NativeSelectOption key={option.value} value={option.value}>
                {option.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          {errorText("role")}
        </Field>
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
        <SubmitButton size="lg" className="w-full">
          Gửi lời mời
        </SubmitButton>
        <p className="text-sm text-muted-foreground">
          Hệ thống chưa gửi thư mời. Vui lòng tự báo người được mời vào trang đăng ký bằng đúng email này.
        </p>
      </FormFieldset>
    </form>
  );
}
