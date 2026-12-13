"use client";

import Link from "next/link";
import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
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

export function ProfileForm({
  initial,
  profileId,
  isSelf,
  cancelHref,
}: {
  initial: ProfileValues;
  profileId?: string;
  isSelf: boolean;
  cancelHref: string;
}) {
  const [state, formAction] = useActionState(
    profileId ? updateProfileAction : createProfileAction,
    { message: "", errors: {}, values: initial },
  );
  const { errors, values } = state;

  const errorProps = (name: keyof ProfileValues) => ({
    "aria-invalid": name in errors,
    "aria-describedby": name in errors ? `${name}-error` : undefined,
  });
  const errorText = (name: keyof ProfileValues) =>
    errors[name] && (
      <p id={`${name}-error`} className="text-sm text-destructive">
        {errors[name]}
      </p>
    );

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      {profileId && <input type="hidden" name="profileId" value={profileId} />}
      <div role="alert" className="text-destructive">
        {state.message}
      </div>
      <Field>
        <Label htmlFor="fullName">Họ và tên</Label>
        <Input
          id="fullName"
          name="fullName"
          autoComplete="off"
          required
          defaultValue={values.fullName}
          {...errorProps("fullName")}
        />
        {errorText("fullName")}
      </Field>
      <Field>
        <Label htmlFor="dateOfBirth">Ngày sinh</Label>
        <Input
          id="dateOfBirth"
          name="dateOfBirth"
          type="date"
          required
          defaultValue={values.dateOfBirth}
          {...errorProps("dateOfBirth")}
        />
        {errorText("dateOfBirth")}
      </Field>
      <Field>
        <Label htmlFor="gender">Giới tính</Label>
        <NativeSelect
          key={values.gender}
          id="gender"
          name="gender"
          required
          defaultValue={values.gender}
          className="w-full"
          {...errorProps("gender")}
        >
          <NativeSelectOption value="">Chọn giới tính</NativeSelectOption>
          <NativeSelectOption value="FEMALE">Nữ</NativeSelectOption>
          <NativeSelectOption value="MALE">Nam</NativeSelectOption>
          <NativeSelectOption value="OTHER">Khác</NativeSelectOption>
        </NativeSelect>
        {errorText("gender")}
      </Field>
      {!isSelf && (
        <Field>
          <Label htmlFor="relationship">Quan hệ</Label>
          <NativeSelect
            key={values.relationship}
            id="relationship"
            name="relationship"
            required
            defaultValue={values.relationship}
            className="w-full"
            {...errorProps("relationship")}
          >
            <NativeSelectOption value="">Chọn quan hệ</NativeSelectOption>
            <NativeSelectOption value="child">Con</NativeSelectOption>
            <NativeSelectOption value="parent">Cha mẹ</NativeSelectOption>
            <NativeSelectOption value="spouse">Vợ/chồng</NativeSelectOption>
            <NativeSelectOption value="other">Khác</NativeSelectOption>
          </NativeSelect>
          {errorText("relationship")}
        </Field>
      )}
      <Field>
        <Label htmlFor="phone">Số điện thoại (không bắt buộc)</Label>
        <Input
          id="phone"
          name="phone"
          type="tel"
          autoComplete="off"
          defaultValue={values.phone}
          {...errorProps("phone")}
        />
        {errorText("phone")}
      </Field>
      <Field>
        <Label htmlFor="insuranceNumber">Số thẻ BHYT (không bắt buộc)</Label>
        <Input
          id="insuranceNumber"
          name="insuranceNumber"
          autoComplete="off"
          defaultValue={values.insuranceNumber}
          {...errorProps("insuranceNumber")}
        />
        {errorText("insuranceNumber")}
      </Field>
      <div className="flex gap-2">
        <SubmitButton size="lg">Lưu</SubmitButton>
        <Button asChild variant="outline" size="lg">
          <Link href={cancelHref}>Hủy</Link>
        </Button>
      </div>
    </form>
  );
}
