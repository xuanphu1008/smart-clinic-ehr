"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { DAY_OF_WEEK_LABELS, type DoctorSchedule } from "@smart-clinic/shared";
import { FormFieldset } from "@/components/form-fieldset";
import { RowItem, RowList } from "@/components/row-list";
import { SubmitButton } from "@/components/submit-button";
import { useFieldIds } from "@/components/use-field-ids";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { formatTime } from "@/lib/format";
import { saveScheduleAction, type ScheduleValues } from "./actions";
import { DeactivateScheduleButton } from "./deactivate-schedule-button";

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

  const sectionRef = useRef<HTMLElement>(null);
  const selected = schedules.some((schedule) => schedule.id === editing?.id) ? editing : null;

  function edit(schedule: DoctorSchedule) {
    flushSync(() => setEditing(schedule));
    sectionRef.current?.querySelector<HTMLSelectElement>('select[name="dayOfWeek"]')?.focus();
  }

  return (
    <section ref={sectionRef} className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold">Ca làm việc</h2>
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
        {schedules.length === 0 ? (
          <p className="text-sm text-muted-foreground">Chưa có ca làm việc nào.</p>
        ) : (
          <RowList>
            {schedules.map((schedule) => {
              const current = selected?.id === schedule.id;
              const label = `${DAY_OF_WEEK_LABELS[schedule.dayOfWeek]}: ${formatTime(schedule.startTime)}–${formatTime(schedule.endTime)}`;
              return (
                <RowItem
                  key={schedule.id}
                  aria-current={current ? "true" : undefined}
                  className={`first:rounded-t-xl last:rounded-b-xl ${current ? "bg-secondary text-secondary-foreground" : ""}`}
                >
                  <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                    <span className="block font-medium">{label}</span>
                    <span className={`block text-sm ${current ? "" : "text-muted-foreground"}`}>
                      Mỗi khung {schedule.slotDurationMinutes} phút, tối đa {schedule.maxPatientsPerSlot} bệnh nhân
                    </span>
                  </span>
                  <Button variant="outline" size="sm" className="text-foreground" onClick={() => edit(schedule)}>
                    Sửa
                  </Button>
                  <DeactivateScheduleButton doctorId={doctorId} scheduleId={schedule.id} label={label} />
                </RowItem>
              );
            })}
          </RowList>
        )}
        <ScheduleFormFields
          key={selected?.id ?? "new"}
          doctorId={doctorId}
          scheduleId={selected?.id}
          initial={selected ? toValues(selected) : EMPTY_VALUES}
          onSaved={() => setEditing(null)}
          onCancel={() => setEditing(null)}
        />
      </div>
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
    <form action={formAction} noValidate className="flex flex-col gap-4 rounded-xl border bg-card p-4 sm:p-6">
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
        <div className="grid grid-cols-2 gap-x-4">
          <Field className="row-span-3 grid grid-rows-subgrid">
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
          <Field className="row-span-3 grid grid-rows-subgrid">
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
        </div>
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
