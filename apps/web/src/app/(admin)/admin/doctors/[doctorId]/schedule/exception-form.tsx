"use client";

import { useActionState } from "react";
import type { ScheduleException } from "@smart-clinic/shared";
import { FormFieldset } from "@/components/form-fieldset";
import { FreshOnVisit } from "@/components/fresh-on-visit";
import { SubmitButton } from "@/components/submit-button";
import { useFieldIds } from "@/components/use-field-ids";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addExceptionAction, type ExceptionValues } from "./actions";
import { DeleteExceptionButton } from "./delete-exception-button";

const EMPTY_VALUES: ExceptionValues = { exceptionDate: "", reason: "", startTime: "", endTime: "" };

export function ExceptionManager({ doctorId, exceptions }: { doctorId: string; exceptions: ScheduleException[] }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">Ngày nghỉ đột xuất</h2>
      {exceptions.length === 0 ? (
        <p className="text-sm text-muted-foreground">Chưa có ngày nghỉ nào.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {exceptions.map((exception) => (
            <li
              key={exception.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4"
            >
              <span className="min-w-0 [overflow-wrap:anywhere]">
                {exception.exceptionDate}
                {exception.startTime && exception.endTime
                  ? ` (${exception.startTime.slice(0, 5)}–${exception.endTime.slice(0, 5)})`
                  : " (cả ngày)"}
                : {exception.reason}
              </span>
              <DeleteExceptionButton doctorId={doctorId} exceptionId={exception.id} label={exception.exceptionDate} />
            </li>
          ))}
        </ul>
      )}
      <AddExceptionForm doctorId={doctorId} />
    </section>
  );
}

function AddExceptionForm({ doctorId }: { doctorId: string }) {
  return (
    <FreshOnVisit>
      <AddExceptionFields doctorId={doctorId} />
    </FreshOnVisit>
  );
}

function AddExceptionFields({ doctorId }: { doctorId: string }) {
  const [state, formAction] = useActionState(addExceptionAction, {
    message: "",
    errors: {},
    values: EMPTY_VALUES,
    needsConfirm: false,
  });
  const { values, errors } = state;
  const { fieldId, errorProps, errorText } = useFieldIds<ExceptionValues>(errors);

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4 rounded-lg border p-4">
      <FormFieldset state={state}>
        <input type="hidden" name="doctorId" value={doctorId} />
        <h3 className="font-medium">Thêm ngày nghỉ</h3>
        <div role="alert" className="text-destructive">
          {state.message}
        </div>
        <Field>
          <Label htmlFor={fieldId("exceptionDate")}>Ngày</Label>
          <Input
            id={fieldId("exceptionDate")}
            name="exceptionDate"
            type="date"
            required
            defaultValue={values.exceptionDate}
            {...errorProps("exceptionDate")}
          />
          {errorText("exceptionDate")}
        </Field>
        <Field>
          <Label htmlFor={fieldId("reason")}>Lý do</Label>
          <Input
            id={fieldId("reason")}
            name="reason"
            autoComplete="off"
            required
            defaultValue={values.reason}
            {...errorProps("reason")}
          />
          {errorText("reason")}
        </Field>
        <Field>
          <Label htmlFor={fieldId("startTime")}>Giờ bắt đầu (để trống nếu nghỉ cả ngày)</Label>
          <Input
            id={fieldId("startTime")}
            name="startTime"
            type="time"
            defaultValue={values.startTime}
            {...errorProps("startTime")}
          />
          {errorText("startTime")}
        </Field>
        <Field>
          <Label htmlFor={fieldId("endTime")}>Giờ kết thúc (để trống nếu nghỉ cả ngày)</Label>
          <Input
            id={fieldId("endTime")}
            name="endTime"
            type="time"
            defaultValue={values.endTime}
            {...errorProps("endTime")}
          />
          {errorText("endTime")}
        </Field>
        <div>
          <SubmitButton>Thêm ngày nghỉ</SubmitButton>
        </div>
        {state.needsConfirm && (
          <div role="alert" className="flex flex-col gap-2 rounded-lg border border-destructive/50 bg-destructive/10 p-4">
            <p className="text-sm">
              Các lịch hẹn đã xác nhận rơi vào khoảng nghỉ này sẽ chuyển sang hủy và bệnh nhân sẽ nhận được thông báo.
            </p>
            <Button type="submit" name="cancelConfirmed" value="true" variant="destructive">
              Xác nhận hủy các lịch đã đặt và lưu ngày nghỉ
            </Button>
          </div>
        )}
      </FormFieldset>
    </form>
  );
}
