"use client";

import { useActionState } from "react";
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
import { revokeMemberAction } from "./member-actions";

type Props = {
  profileId: string;
  memberId: string;
  label: string;
  invited: boolean;
};

export function RevokeMemberButton(props: Props) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          aria-label={`Thu hồi ${props.label}`}
        >
          Thu hồi
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <RevokeForm {...props} />
      </AlertDialogContent>
    </AlertDialog>
  );
}

function RevokeForm({ profileId, memberId, label, invited }: Props) {
  const [state, formAction] = useActionState(revokeMemberAction, {
    message: "",
  });

  return (
    <form action={formAction} className="contents">
      <input type="hidden" name="profileId" value={profileId} />
      <input type="hidden" name="memberId" value={memberId} />
      <AlertDialogHeader>
        <AlertDialogTitle className="[overflow-wrap:anywhere]">
          {invited ? "Thu hồi lời mời gửi tới" : "Thu hồi quyền xem của"} {label}?
        </AlertDialogTitle>
        <AlertDialogDescription>
          {invited
            ? "Người này sẽ không còn thấy lời mời."
            : "Người này sẽ không xem được hồ sơ nữa."}{" "}
          Bạn có thể mời lại sau.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <div role="alert" className="text-sm text-destructive">
        {state.message}
      </div>
      <AlertDialogFooter>
        <AlertDialogCancel>Giữ lại</AlertDialogCancel>
        <SubmitButton variant="destructive">Thu hồi</SubmitButton>
      </AlertDialogFooter>
    </form>
  );
}
