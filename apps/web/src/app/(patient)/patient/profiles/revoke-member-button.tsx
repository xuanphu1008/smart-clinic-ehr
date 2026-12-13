"use client";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { revokeMemberAction } from "./member-actions";

type Props = {
  profileId: string;
  memberId: string;
  email: string;
  fullName: string | null;
  invited: boolean;
};

export function RevokeMemberButton({
  profileId,
  memberId,
  email,
  fullName,
  invited,
}: Props) {
  const label = fullName ? `${fullName} (${email})` : email;

  return (
    <ConfirmDialog
      trigger={
        <Button variant="outline" size="sm" aria-label={`Thu hồi ${label}`}>
          Thu hồi
        </Button>
      }
      title={`${invited ? "Thu hồi lời mời gửi tới" : "Thu hồi quyền xem của"} ${label}?`}
      description={`${invited ? "Người này sẽ không còn thấy lời mời." : "Người này sẽ không xem được hồ sơ nữa."} Bạn có thể mời lại sau.`}
      action={revokeMemberAction}
      fields={{ profileId, memberId }}
      submitLabel="Thu hồi"
    />
  );
}
