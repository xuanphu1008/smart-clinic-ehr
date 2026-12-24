"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormFieldset } from "@/components/form-fieldset";
import { FreshOnVisit } from "@/components/fresh-on-visit";
import { SubmitButton } from "@/components/submit-button";
import { useFieldIds } from "@/components/use-field-ids";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import {
  createDoctorAction,
  updateDoctorAction,
  type DoctorValues,
  type EditDoctorValues,
} from "./actions";

type Specialty = { id: string; name: string };
type Candidate = { id: string; fullName: string; email: string };

function DoctorFields<V extends Record<string, string>>({
  values,
  errors,
  specialties,
}: {
  values: V;
  errors: Partial<Record<keyof V, string>>;
  specialties: Specialty[];
}) {
  const { fieldId, errorProps, errorText } = useFieldIds<V>(errors);

  return (
    <>
      <Field>
        <Label htmlFor={fieldId("specialtyId")}>Chuyên khoa</Label>
        <NativeSelect
          key={values.specialtyId}
          id={fieldId("specialtyId")}
          name="specialtyId"
          required
          defaultValue={values.specialtyId}
          className="w-full"
          {...errorProps("specialtyId")}
        >
          <NativeSelectOption value="">Chọn chuyên khoa</NativeSelectOption>
          {specialties.map((specialty) => (
            <NativeSelectOption key={specialty.id} value={specialty.id}>
              {specialty.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        {errorText("specialtyId")}
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field>
          <Label htmlFor={fieldId("degree")}>Học vị (không bắt buộc)</Label>
          <Input
            id={fieldId("degree")}
            name="degree"
            autoComplete="off"
            defaultValue={values.degree}
            {...errorProps("degree")}
          />
          {errorText("degree")}
        </Field>
        <Field>
          <Label htmlFor={fieldId("licenseNumber")}>Số chứng chỉ hành nghề (không bắt buộc)</Label>
          <Input
            id={fieldId("licenseNumber")}
            name="licenseNumber"
            autoComplete="off"
            defaultValue={values.licenseNumber}
            {...errorProps("licenseNumber")}
          />
          {errorText("licenseNumber")}
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field>
          <Label htmlFor={fieldId("experienceYears")}>Số năm kinh nghiệm</Label>
          <Input
            id={fieldId("experienceYears")}
            name="experienceYears"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            defaultValue={values.experienceYears}
            {...errorProps("experienceYears")}
          />
          {errorText("experienceYears")}
        </Field>
        <Field>
          <Label htmlFor={fieldId("roomNumber")}>Số phòng (không bắt buộc)</Label>
          <Input
            id={fieldId("roomNumber")}
            name="roomNumber"
            autoComplete="off"
            defaultValue={values.roomNumber}
            {...errorProps("roomNumber")}
          />
          {errorText("roomNumber")}
        </Field>
      </div>
      <Field>
        <Label htmlFor={fieldId("consultationFee")}>Phí khám (đồng)</Label>
        <Input
          id={fieldId("consultationFee")}
          name="consultationFee"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          defaultValue={values.consultationFee}
          {...errorProps("consultationFee")}
        />
        {errorText("consultationFee")}
      </Field>
      <Field>
        <Label htmlFor={fieldId("bio")}>Giới thiệu (không bắt buộc)</Label>
        <Input id={fieldId("bio")} name="bio" autoComplete="off" defaultValue={values.bio} {...errorProps("bio")} />
        {errorText("bio")}
      </Field>
    </>
  );
}

type NewDoctorFormProps = {
  initial: DoctorValues;
  specialties: Specialty[];
  candidates: Candidate[];
  cancelHref: string;
};

export function NewDoctorForm(props: NewDoctorFormProps) {
  return (
    <FreshOnVisit>
      <NewDoctorFields {...props} />
    </FreshOnVisit>
  );
}

function NewDoctorFields({ initial, specialties, candidates, cancelHref }: NewDoctorFormProps) {
  const [state, formAction] = useActionState(createDoctorAction, {
    message: "",
    errors: {},
    values: initial,
  });
  const { values, errors } = state;
  const { fieldId, errorProps, errorText } = useFieldIds<DoctorValues>(errors);

  return (
    <form action={formAction} noValidate>
      <FormFieldset state={state}>
        <div role="alert" className="text-destructive">
          {state.message}
        </div>
        <Field>
          <Label htmlFor={fieldId("userId")}>Tài khoản bác sĩ</Label>
          <NativeSelect
            key={values.userId}
            id={fieldId("userId")}
            name="userId"
            required
            defaultValue={values.userId}
            className="w-full"
            {...errorProps("userId")}
          >
            <NativeSelectOption value="">Chọn tài khoản</NativeSelectOption>
            {candidates.map((candidate) => (
              <NativeSelectOption key={candidate.id} value={candidate.id}>
                {candidate.fullName} ({candidate.email})
              </NativeSelectOption>
            ))}
          </NativeSelect>
          {errorText("userId")}
          {candidates.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Chưa có tài khoản nào đăng ký với vai trò bác sĩ chưa gắn hồ sơ. Mời ở trang Nhân viên trước.
            </p>
          )}
        </Field>
        <DoctorFields values={values} errors={errors} specialties={specialties} />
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

type EditDoctorFormProps = {
  doctorId: string;
  initial: EditDoctorValues;
  specialties: Specialty[];
  accountLabel: string;
  cancelHref: string;
};

export function EditDoctorForm(props: EditDoctorFormProps) {
  return (
    <FreshOnVisit>
      <EditDoctorFields {...props} />
    </FreshOnVisit>
  );
}

function EditDoctorFields({ doctorId, initial, specialties, accountLabel, cancelHref }: EditDoctorFormProps) {
  const [state, formAction] = useActionState(updateDoctorAction, {
    message: "",
    errors: {},
    values: initial,
  });
  const { values, errors } = state;
  const { fieldId } = useFieldIds<EditDoctorValues>(errors);

  return (
    <form action={formAction} noValidate>
      <FormFieldset state={state}>
        <input type="hidden" name="doctorId" value={doctorId} />
        <div role="alert" className="text-destructive">
          {state.message}
        </div>
        <Field>
          <Label>Tài khoản</Label>
          <p className="[overflow-wrap:anywhere]">{accountLabel}</p>
        </Field>
        <DoctorFields values={values} errors={errors} specialties={specialties} />
        <Field orientation="horizontal" className="min-h-10">
          <Label htmlFor={fieldId("isActive")} className="min-h-10">Đang nhận lịch khám</Label>
          <input
            id={fieldId("isActive")}
            name="isActive"
            type="checkbox"
            className="size-5 accent-primary"
            defaultChecked={values.isActive === "on"}
          />
        </Field>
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
