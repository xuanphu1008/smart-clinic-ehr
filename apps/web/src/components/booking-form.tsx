"use client";

import { useActionState, useState } from "react";
import { type DaySlots, type DoctorDirectoryEntry, type ProfileSummary } from "@smart-clinic/shared";
import { FormFieldset } from "@/components/form-fieldset";
import { FreshOnVisit } from "@/components/fresh-on-visit";
import { SubmitButton } from "@/components/submit-button";
import { useFieldIds } from "@/components/use-field-ids";
import { Card, CardContent } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import type { FormState } from "@/lib/form";
import { formatDate, formatTime, weekdayOf } from "@/lib/format";
import { dayParts, hasOpenSlot, shortWeekday } from "@/lib/slots";

export type BookingValues = { profileId: string; symptomsNote: string };
export type BookingFormState = FormState<BookingValues>;

type Props = {
  doctor: DoctorDirectoryEntry;
  slots: DaySlots[];
  profiles: ProfileSummary[];
  action: (previous: BookingFormState, formData: FormData) => Promise<BookingFormState>;
  emptyProfilesMessage: string;
};

const choiceClass =
  "relative flex flex-col items-center justify-center rounded-lg border border-input bg-card transition-colors has-[:checked]:border-primary has-[:checked]:bg-primary has-[:checked]:text-primary-foreground has-[:disabled]:opacity-50 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring";
const radioClass = "absolute inset-0 cursor-pointer opacity-0 disabled:cursor-not-allowed";

export function BookingForm(props: Props) {
  return (
    <FreshOnVisit>
      <BookingFields {...props} />
    </FreshOnVisit>
  );
}

function BookingFields({ doctor, slots, profiles, action, emptyProfilesMessage }: Props) {
  const [state, formAction] = useActionState(action, {
    message: "",
    errors: {},
    values: { profileId: "", symptomsNote: "" },
  });
  const { values, errors } = state;
  const { fieldId, errorProps, errorText } = useFieldIds<BookingValues>(errors);
  const [profileId, setProfileId] = useState(values.profileId);
  const [pickedDate, setPickedDate] = useState("");
  const [pickedSlot, setPickedSlot] = useState("");
  const [missing, setMissing] = useState(false);
  const [answered, setAnswered] = useState(state);

  const day = slots.find((item) => item.date === pickedDate && hasOpenSlot(item)) ?? slots.find(hasOpenSlot);
  const slot = day?.slots.find((item) => item.remaining > 0 && `${day.date}|${item.start}` === pickedSlot);
  const profile = profiles.find((item) => item.id === profileId);
  const movedDay =
    pickedDate && day && day.date !== pickedDate
      ? `Ngày ${formatDate(pickedDate)} không còn giờ trống, đang hiện ngày ${formatDate(day.date)}.`
      : "";
  const notice = state === answered ? "" : `${state.message} ${movedDay}`.trim();
  const review = [
    ["Bác sĩ", doctor.fullName],
    ["Ngày khám", day && `${weekdayOf(day.date)}, ${formatDate(day.date)}`],
    ["Giờ khám", slot && formatTime(slot.start)],
    ["Người khám", profile?.fullName],
    ["Phí khám", `${doctor.consultationFee.toLocaleString("vi-VN")} đồng`],
  ];

  return (
    <form
      action={formAction}
      noValidate
      onReset={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        if (event.key === "Enter" && event.target instanceof HTMLInputElement) event.preventDefault();
      }}
      onSubmit={(event) => {
        if (slot) return;
        event.preventDefault();
        setMissing(true);
        event.currentTarget.querySelector<HTMLInputElement>('input[name="slot"]:not(:disabled)')?.focus();
      }}
    >
      <FormFieldset state={state}>
        <input type="hidden" name="doctorId" value={doctor.id} />
        <div className="grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="flex min-w-0 flex-col gap-8">
            {day ? (
              <>
                <fieldset className="min-w-0">
                  <legend className="mb-2 text-xl font-semibold">Chọn ngày</legend>
                  <div className="flex gap-2 overflow-x-auto p-1 lg:grid lg:grid-cols-7 lg:overflow-visible lg:p-0">
                    {slots.map((item) => (
                      <label key={item.date} className={`${choiceClass} min-h-14 min-w-16 shrink-0 px-2 py-1`}>
                        <input
                          type="radio"
                          name="day"
                          value={item.date}
                          aria-label={`${weekdayOf(item.date)}, ${formatDate(item.date)}`}
                          className={radioClass}
                          checked={item.date === day.date}
                          disabled={!hasOpenSlot(item)}
                          onChange={() => {
                            setPickedDate(item.date);
                            setPickedSlot("");
                            setAnswered(state);
                          }}
                        />
                        <span aria-hidden="true" className="text-sm">
                          {shortWeekday(item.date)}
                        </span>
                        <span aria-hidden="true" className="font-medium">
                          {formatDate(item.date).slice(0, 5)}
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <fieldset className="min-w-0">
                  <legend className="mb-2 text-xl font-semibold">Chọn khung giờ</legend>
                  <div className="flex flex-col gap-4">
                    {missing && !slot && (
                      <p role="alert" className="text-sm text-destructive">
                        Vui lòng chọn giờ khám.
                      </p>
                    )}
                    {dayParts(day.slots).map((part) => (
                      <div key={part.title} className="flex flex-col gap-2">
                        <p className="text-sm font-medium">{part.title}</p>
                        <div className="grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-2">
                          {part.slots.map((item) => {
                            const value = `${day.date}|${item.start}`;
                            const full = item.remaining <= 0;
                            return (
                              <label key={value} className={`${choiceClass} h-12`}>
                                <input
                                  type="radio"
                                  name="slot"
                                  value={value}
                                  className={radioClass}
                                  checked={slot?.start === item.start}
                                  disabled={full}
                                  onChange={() => {
                                    setPickedDate(day.date);
                                    setPickedSlot(value);
                                    setMissing(false);
                                    setAnswered(state);
                                  }}
                                />
                                <span className={full ? "line-through" : undefined}>{formatTime(item.start)}</span>
                                {full && <span className="sr-only"> hết chỗ</span>}
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </fieldset>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">Bác sĩ chưa có khung giờ trống trong 30 ngày tới.</p>
            )}
          </div>
          <div className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
            <Field>
              <Label htmlFor={fieldId("profileId")}>Hồ sơ đặt khám</Label>
              <NativeSelect
                id={fieldId("profileId")}
                name="profileId"
                required
                value={profileId}
                onChange={(event) => setProfileId(event.target.value)}
                className="w-full"
                {...errorProps("profileId")}
              >
                <NativeSelectOption value="">Chọn hồ sơ</NativeSelectOption>
                {profiles.map((item) => (
                  <NativeSelectOption key={item.id} value={item.id}>
                    {item.fullName}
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
            <Card role="region" aria-labelledby={fieldId("review")}>
              <CardContent className="flex flex-col gap-4">
                <h2 id={fieldId("review")} className="text-xl font-semibold">
                  Xem lại
                </h2>
                <dl className="flex flex-col gap-2">
                  {review.map(([term, value]) => (
                    <div key={term} className="flex justify-between gap-4">
                      <dt className="text-muted-foreground">{term}</dt>
                      <dd
                        className={`min-w-0 text-right [overflow-wrap:anywhere] ${value ? "font-medium" : "text-muted-foreground"}`}
                      >
                        {value || "Chưa chọn"}
                      </dd>
                    </div>
                  ))}
                </dl>
                <div role="alert" className="text-destructive empty:hidden">
                  {notice}
                </div>
                {day && <SubmitButton className="w-full">Đặt lịch</SubmitButton>}
              </CardContent>
            </Card>
          </div>
        </div>
      </FormFieldset>
    </form>
  );
}
