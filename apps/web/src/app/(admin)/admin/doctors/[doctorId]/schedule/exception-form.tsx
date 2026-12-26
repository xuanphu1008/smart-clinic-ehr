"use client";

import { useActionState } from "react";
import type { ScheduleException } from "@smart-clinic/shared";
import { FormFieldset } from "@/components/form-fieldset";
import { FreshOnVisit } from "@/components/fresh-on-visit";
import { RowItem, RowList } from "@/components/row-list";
import { SubmitButton } from "@/components/submit-button";
import { useFieldIds } from "@/components/use-field-ids";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDate, formatTime } from "@/lib/format";
import { addExceptionAction, type ExceptionValues } from "./actions";
import { DeleteExceptionButton } from "./delete-exception-button";

const EMPTY_VALUES: ExceptionValues = { exceptionDate: "", reason: "", startTime: "", endTime: "" };

export function ExceptionManager({ doctorId, exceptions }: { doctorId: string; exceptions: ScheduleException[] }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold">Ngày nghỉ đột xuất</h2>
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
        {exceptions.length === 0 ? (
          <p className="text-sm text-muted-foreground">Chưa có ngày nghỉ nào.</p>
        ) : (
          <RowList>
            {exceptions.map((exception) => (
              <RowItem key={exception.id}>
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                  <span className="block">
                    <span className="font-medium">{formatDate(exception.exceptionDate)}</span>{" "}
                    {exception.startTime && exception.endTime
                      ? `${formatTime(exception.startTime)}–${formatTime(exception.endTime)}`
                      : "cả ngày"}
                  </span>
                  <span className="block text-sm text-muted-foreground">{exception.reason}</span>
                </span>
                <DeleteExceptionButton doctorId={doctorId} exceptionId={exception.id} label={formatDate(exception.exceptionDate)} />
              </RowItem>
            ))}
          </RowList>
        )}
        <AddExceptionForm doctorId={doctorId} />
      </div>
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
    <form action={formAction} noValidate className="flex flex-col gap-4 rounded-xl border bg-card p-4 sm:p-6">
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
        <div className="grid grid-cols-2 gap-x-4">
          <Field className="row-span-3 grid grid-rows-subgrid">
            <Label className="self-end" htmlFor={fieldId("startTime")}>Giờ bắt đầu (để trống nếu nghỉ cả ngày)</Label>
            <Input
              id={fieldId("startTime")}
              name="startTime"
              type="time"
              defaultValue={values.startTime}
              {...errorProps("startTime")}
            />
            {errorText("startTime")}
          </Field>
          <Field className="row-span-3 grid grid-rows-subgrid">
            <Label className="self-end" htmlFor={fieldId("endTime")}>Giờ kết thúc (để trống nếu nghỉ cả ngày)</Label>
            <Input
              id={fieldId("endTime")}
              name="endTime"
              type="time"
              defaultValue={values.endTime}
              {...errorProps("endTime")}
            />
            {errorText("endTime")}
          </Field>
        </div>
        <div>
          <SubmitButton variant="secondary">Thêm ngày nghỉ</SubmitButton>
        </div>
        {state.needsConfirm && (
          <div role="alert" className="flex flex-col gap-2 rounded-lg border border-destructive bg-destructive-soft p-4">
            <p className="text-sm">
              Các lịch hẹn đã xác nhận rơi vào khoảng nghỉ này sẽ chuyển sang hủy. Hệ
              thống chưa gửi thông báo cho bệnh nhân, phòng khám cần tự báo cho họ.
            </p>
            <Button
              type="submit"
              name="cancelConfirmed"
              value="true"
              variant="destructive"
              className="h-auto min-h-12 border-destructive py-2 whitespace-normal"
            >
              Xác nhận hủy các lịch đã đặt và lưu ngày nghỉ
            </Button>
          </div>
        )}
      </FormFieldset>
    </form>
  );
}
