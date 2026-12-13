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
import { deleteProfileAction } from "./actions";

type Props = { profileId: string; fullName: string };

export function DeleteProfileButton(props: Props) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="destructive">Xóa hồ sơ</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <DeleteForm {...props} />
      </AlertDialogContent>
    </AlertDialog>
  );
}

function DeleteForm({ profileId, fullName }: Props) {
  const [state, formAction] = useActionState(deleteProfileAction, {
    message: "",
  });

  return (
    <form action={formAction} className="contents">
      <input type="hidden" name="profileId" value={profileId} />
      <AlertDialogHeader>
        <AlertDialogTitle className="[overflow-wrap:anywhere]">
          Xóa hồ sơ {fullName}?
        </AlertDialogTitle>
        <AlertDialogDescription>
          Người thân được liên kết sẽ không xem được nữa và các liên kết chia
          sẻ ngừng hoạt động. Bạn không tự khôi phục được hồ sơ.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <div role="alert" className="text-sm text-destructive">
        {state.message}
      </div>
      <AlertDialogFooter>
        <AlertDialogCancel>Giữ lại</AlertDialogCancel>
        <SubmitButton variant="destructive">Xóa hồ sơ</SubmitButton>
      </AlertDialogFooter>
    </form>
  );
}
