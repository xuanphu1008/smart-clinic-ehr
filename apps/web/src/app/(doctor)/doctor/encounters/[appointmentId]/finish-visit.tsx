"use client";

import { useActionState, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { PrescriptionItems } from "@/components/prescription-items";
import { SubmitButton } from "@/components/submit-button";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { keepOnFailure } from "@/lib/keep-on-failure";
import { QueueActionForm } from "../../queue-actions";
import { callBackAction, endVisitAction, reviewSigningAction, signEncounterAction, type SigningReview } from "./actions";
import { useEncounterState } from "./encounter-state";
import { hasHighWarning, SafetyReport } from "./prescription-safety";

export function ClosedNotice({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => ref.current?.focus(), []);

  return (
    <p ref={ref} tabIndex={-1} className="outline-none">
      {children}
    </p>
  );
}

export function FinishVisit({ appointmentId, testing }: { appointmentId: string; testing: boolean }) {
  const { unsaved } = useEncounterState();
  const reasonId = useId();

  return (
    <>
      {testing && <p>Người bệnh đang đi xét nghiệm. Gọi lại vào khám rồi mới ký được.</p>}
      <p role="status" className="text-warning empty:hidden">
        {unsaved.length > 0 &&
          `Còn phần chưa lưu. Bấm ${unsaved.map((label) => `"${label}"`).join(", ")} hoặc đóng biểu mẫu đó rồi mới ký.`}
      </p>
      <div className="flex flex-wrap items-start gap-3">
        {testing ? (
          <QueueActionForm appointmentId={appointmentId} action={callBackAction} label="Gọi lại vào khám" size="default" />
        ) : (
          <SignDialog appointmentId={appointmentId} disabled={unsaved.length > 0} />
        )}
        <ConfirmDialog
          trigger={<Button variant="outline">Bệnh nhân bỏ về</Button>}
          title="Người bệnh bỏ về?"
          description="Lịch khám chuyển sang đã hủy và không khám tiếp được. Phần đã lưu vẫn nằm trong bệnh án, phần chưa lưu sẽ mất. Người bệnh và lễ tân xem được lý do này."
          action={endVisitAction}
          fields={{ appointmentId }}
          submitLabel="Kết thúc ca"
        >
          <Field>
            <Label htmlFor={reasonId}>Lý do</Label>
            <Input id={reasonId} name="reason" autoComplete="off" maxLength={500} required />
          </Field>
        </ConfirmDialog>
      </div>
    </>
  );
}

function SignDialog({ appointmentId, disabled }: { appointmentId: string; disabled: boolean }) {
  const [open, setOpen] = useState(false);
  const [locked, setLocked] = useState(false);

  useLayoutEffect(() => () => setOpen(false), []);

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!locked) setOpen(next);
      }}
    >
      <AlertDialogTrigger asChild>
        <Button disabled={disabled}>Ký bệnh án</Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="max-w-xl">
        <SignForm appointmentId={appointmentId} onPending={setLocked} />
      </AlertDialogContent>
    </AlertDialog>
  );
}

function SignForm({ appointmentId, onPending }: { appointmentId: string; onPending: (pending: boolean) => void }) {
  const [review, setReview] = useState<SigningReview | "loading" | "failed">("loading");
  const [attempt, setAttempt] = useState(0);
  const [reason, setReason] = useState("");
  const reasonId = useId();
  const reload = useCallback(() => {
    setReview("loading");
    setAttempt((value) => value + 1);
  }, []);
  const [state, formAction, pending] = useActionState(
    keepOnFailure(async (previous: { message: string }, formData: FormData) => {
      const next = await signEncounterAction(previous, formData);
      if (next.message) reload();
      return next;
    }),
    { message: "" },
  );

  useEffect(() => {
    let stale = false;
    const finish = (next: SigningReview | "failed") => {
      if (!stale) setReview(next);
    };
    reviewSigningAction(appointmentId).then(finish, () => finish("failed"));
    return () => {
      stale = true;
    };
  }, [appointmentId, attempt]);

  useEffect(() => {
    onPending(pending);
    return () => onPending(false);
  }, [pending, onPending]);

  const ready = typeof review === "object" ? review : null;
  const high = hasHighWarning(ready?.safety);

  return (
    <form action={formAction} noValidate className="contents">
      <input type="hidden" name="appointmentId" value={appointmentId} />
      <input type="hidden" name="highSignature" value={ready?.safety?.high_signature ?? ""} />
      <AlertDialogHeader>
        <AlertDialogTitle>Ký bệnh án?</AlertDialogTitle>
        <AlertDialogDescription>
          Ký rồi thì không sửa được bệnh án. Đơn thuốc còn hủy hoặc thay được trong 24 giờ.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <div role="alert" className="text-destructive empty:hidden">
        {state.message}
      </div>
      <p role="status" className="empty:hidden">
        {review === "loading" && "Đang xem lại bệnh án…"}
        {review === "failed" && "Chưa xem lại được bệnh án nên chưa ký được."}
      </p>
      {review === "failed" && (
        <Button type="button" variant="outline" size="sm" className="w-fit" onClick={reload}>
          Thử lại
        </Button>
      )}
      {ready && <ReviewSummary review={ready} onRetry={reload} />}
      {ready && high && ready.blockers.length === 0 && (
        <Field>
          <Label htmlFor={reasonId}>Lý do vẫn kê khi có cảnh báo mức cao</Label>
          <Textarea
            id={reasonId}
            name="overrideReason"
            maxLength={500}
            required
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </Field>
      )}
      <AlertDialogFooter>
        <AlertDialogCancel disabled={pending}>Chưa ký</AlertDialogCancel>
        {ready?.blockers.length === 0 && <SubmitButton>Ký bệnh án</SubmitButton>}
      </AlertDialogFooter>
    </form>
  );
}

function ReviewSummary({ review, onRetry }: { review: SigningReview; onRetry: () => void }) {
  const { blockers, diagnosis, items, hasVitals, safety } = review;

  if (blockers.length > 0) {
    return (
      <div className="flex flex-col gap-2">
        <p className="font-semibold text-destructive">Chưa ký được:</p>
        <ul className="list-disc pl-5 [overflow-wrap:anywhere]">
          {blockers.map((blocker) => (
            <li key={blocker}>{blocker}</li>
          ))}
        </ul>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3 [overflow-wrap:anywhere]">
      <p>Chẩn đoán chính: {diagnosis}</p>
      <p>{items.length === 0 ? "Không kê đơn thuốc." : `Đơn ${items.length} thuốc:`}</p>
      {items.length > 0 && <PrescriptionItems items={items} />}
      {!hasVitals && <p className="text-warning">Chưa nhập sinh hiệu.</p>}
      {items.length > 0 && <SafetyReport safety={safety} checking={false} onRetry={onRetry} />}
    </div>
  );
}
