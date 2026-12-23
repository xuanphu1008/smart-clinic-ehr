"use client";

import { useActionState } from "react";
import { DAY_OF_WEEK_LABELS, type DaySlots, type DoctorDirectoryEntry, type ProfileSummary } from "@smart-clinic/shared";
import { FormFieldset } from "@/components/form-fieldset";
import { SubmitButton } from "@/components/submit-button";
import { useFieldIds } from "@/components/use-field-ids";
import { Field } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import type { FormState } from "@/lib/form";

export type BookingValues = { profileId: string; symptomsNote: string };
export type BookingFormState = FormState<BookingValues>;

function dayLabel(date: string): string {
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  return `${date} (${DAY_OF_WEEK_LABELS[weekday]})`;
}

type Props = {
  doctor: DoctorDirectoryEntry;
  slots: DaySlots[];
  profiles: ProfileSummary[];
  action: (previous: BookingFormState, formData: FormData) => Promise<BookingFormState>;
  emptyProfilesMessage: string;
};

export function BookingForm({ doctor, slots, profiles, action, emptyProfilesMessage }: Props) {
  const [state, formAction] = useActionState(action, {
    message: "",
    errors: {},
    values: { profileId: "", symptomsNote: "" },
  });
  const { values, errors } = state;
  const { fieldId, errorProps, errorText } = useFieldIds<BookingValues>(errors);

  return (
    <form action={formAction} noValidate className="flex flex-col gap-6">
      <FormFieldset state={state}>
        <input type="hidden" name="doctorId" value={doctor.id} />
        <div role="alert" className="text-destructive">
          {state.message}
        </div>
        <Field>
          <Label htmlFor={fieldId("profileId")}>Hồ sơ đặt khám</Label>
          <NativeSelect
            key={values.profileId}
            id={fieldId("profileId")}
            name="profileId"
            required
            defaultValue={values.profileId}
            className="w-full"
            {...errorProps("profileId")}
          >
            <NativeSelectOption value="">Chọn hồ sơ</NativeSelectOption>
            {profiles.map((profile) => (
              <NativeSelectOption key={profile.id} value={profile.id}>
                {profile.fullName}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          {errorText("profileId")}
          {profiles.length === 0 && <p className="text-sm text-muted-foreground">{emptyProfilesMessage}</p>}
        </Field>
        <Field>
          <Label htmlFor={fieldId("symptomsNote")}>Ghi chú triệu chứng (không bắt buộc)</Label>
          <Textarea
            id={fieldId("symptomsNote")}
            name="symptomsNote"
            defaultValue={values.symptomsNote}
            {...errorProps("symptomsNote")}
          />
          {errorText("symptomsNote")}
        </Field>
        <div className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">Chọn khung giờ</h2>
          {slots.length === 0 ? (
            <p className="text-sm text-muted-foreground">Bác sĩ chưa có khung giờ trống trong 30 ngày tới.</p>
          ) : (
            slots.map((day) => (
              <div key={day.date} className="flex flex-col gap-2">
                <h3 className="text-sm font-medium">{dayLabel(day.date)}</h3>
                <div className="flex flex-wrap gap-2">
                  {day.slots.map((slot) => (
                    <SubmitButton
                      key={slot.start}
                      name="slot"
                      value={`${day.date}|${slot.start}`}
                      variant="outline"
                      size="sm"
                      disabled={slot.remaining <= 0}
                    >
                      {slot.start.slice(0, 5)}
                    </SubmitButton>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </FormFieldset>
    </form>
  );
}
