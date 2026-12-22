"use client";

import { useActionState, useEffect, useState } from "react";
import { DAY_OF_WEEK_LABELS, type DoctorSchedule } from "@smart-clinic/shared";
import { FormFieldset } from "@/components/form-fieldset";
import { SubmitButton } from "@/components/submit-button";
import { useFieldIds } from "@/components/use-field-ids";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { saveScheduleAction, type ScheduleValues } from "./actions";

const EMPTY_VALUES: ScheduleValues = {
  dayOfWeek: "",
  startTime: "",
  endTime: "",
  slotDurationMinutes: "",
  maxPatientsPerSlot: "",
};

const ORDERED_DAYS = [1, 2, 3, 4, 5, 6, 0] as const;

function toValues(schedule: DoctorSchedule): ScheduleValues {
  return {
    dayOfWeek: String(schedule.dayOfWeek),
    startTime: schedule.startTime.slice(0, 5),
    endTime: schedule.endTime.slice(0, 5),
    slotDurationMinutes: String(schedule.slotDurationMinutes),
    maxPatientsPerSlot: String(schedule.maxPatientsPerSlot),
  };
}

export function ScheduleManager({ doctorId, schedules }: { doctorId: string; schedules: DoctorSchedule[] }) {
  const [editing, setEditing] = useState<DoctorSchedule | null>(null);

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">Ca làm việc</h2>
      {schedules.length === 0 ? (
        <p className="text-sm text-muted-foreground">Chưa có ca làm việc nào.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {schedules.map((schedule) => (
            <li
              key={schedule.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4"
            >
              <span className="min-w-0 [overflow-wrap:anywhere]">
                {DAY_OF_WEEK_LABELS[schedule.dayOfWeek]}: {schedule.startTime.slice(0, 5)}–{schedule.endTime.slice(0, 5)},
                mỗi khung {schedule.slotDurationMinutes} phút, tối đa {schedule.maxPatientsPerSlot} bệnh nhân
              </span>
              <Button variant="outline" size="sm" onClick={() => setEditing(schedule)}>
                Sửa
              </Button>
            </li>
          ))}
        </ul>
      )}
      <ScheduleFormFields
        key={editing?.id ?? "new"}
        doctorId={doctorId}
        scheduleId={editing?.id}
        initial={editing ? toValues(editing) : EMPTY_VALUES}
        onSaved={() => setEditing(null)}
        onCancel={() => setEditing(null)}
      />
    </section>
  );
}

function ScheduleFormFields({
  doctorId,
  scheduleId,
  initial,
  onSaved,
  onCancel,
}: {
  doctorId: string;
  scheduleId?: string;
  initial: ScheduleValues;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [state, formAction] = useActionState(saveScheduleAction, {
    message: "",
    errors: {},
    values: initial,
    savedAt: 0,
  });
  const { values, errors } = state;
  const { fieldId, errorProps, errorText } = useFieldIds<ScheduleValues>(errors);

  useEffect(() => {
    if (state.savedAt > 0) onSaved();
  }, [state.savedAt, onSaved]);

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4 rounded-lg border p-4">
      <FormFieldset state={state}>
        <input type="hidden" name="doctorId" value={doctorId} />
        {scheduleId && <input type="hidden" name="scheduleId" value={scheduleId} />}
        <h3 className="font-medium">{scheduleId ? "Sửa ca làm việc" : "Thêm ca làm việc"}</h3>
        <div role="alert" className="text-destructive">
          {state.message}
        </div>
        <Field>
          <Label htmlFor={fieldId("dayOfWeek")}>Thứ</Label>
          <NativeSelect
            key={values.dayOfWeek}
            id={fieldId("dayOfWeek")}
            name="dayOfWeek"
            required
            defaultValue={values.dayOfWeek}
            className="w-full"
            {...errorProps("dayOfWeek")}
          >
            <NativeSelectOption value="">Chọn thứ</NativeSelectOption>
            {ORDERED_DAYS.map((day) => (
              <NativeSelectOption key={day} value={String(day)}>
                {DAY_OF_WEEK_LABELS[day]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          {errorText("dayOfWeek")}
        </Field>
        <Field>
          <Label htmlFor={fieldId("startTime")}>Giờ bắt đầu</Label>
          <Input
            id={fieldId("startTime")}
            name="startTime"
            type="time"
            required
            defaultValue={values.startTime}
            {...errorProps("startTime")}
          />
          {errorText("startTime")}
        </Field>
        <Field>
          <Label htmlFor={fieldId("endTime")}>Giờ kết thúc</Label>
          <Input
            id={fieldId("endTime")}
            name="endTime"
            type="time"
            required
            defaultValue={values.endTime}
            {...errorProps("endTime")}
          />
          {errorText("endTime")}
        </Field>
        <Field>
          <Label htmlFor={fieldId("slotDurationMinutes")}>Độ dài mỗi khung giờ</Label>
          <NativeSelect
            key={values.slotDurationMinutes}
            id={fieldId("slotDurationMinutes")}
            name="slotDurationMinutes"
            required
            defaultValue={values.slotDurationMinutes}
            className="w-full"
            {...errorProps("slotDurationMinutes")}
          >
            <NativeSelectOption value="">Chọn độ dài</NativeSelectOption>
            {(["15", "20", "30"] as const).map((value) => (
              <NativeSelectOption key={value} value={value}>
                {value} phút
              </NativeSelectOption>
            ))}
          </NativeSelect>
          {errorText("slotDurationMinutes")}
        </Field>
        <Field>
          <Label htmlFor={fieldId("maxPatientsPerSlot")}>Số bệnh nhân mỗi khung giờ</Label>
          <Input
            id={fieldId("maxPatientsPerSlot")}
            name="maxPatientsPerSlot"
            type="text"
            inputMode="numeric"
            required
            defaultValue={values.maxPatientsPerSlot}
            {...errorProps("maxPatientsPerSlot")}
          />
          {errorText("maxPatientsPerSlot")}
        </Field>
        <div className="flex gap-2">
          <SubmitButton>Lưu</SubmitButton>
          {scheduleId && (
            <Button type="button" variant="outline" onClick={onCancel}>
              Hủy
            </Button>
          )}
        </div>
      </FormFieldset>
    </form>
  );
}
