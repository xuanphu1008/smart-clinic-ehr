"use client";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { revokeInvitationAction } from "./actions";

type Props = { invitationId: string; email: string };

export function RevokeInvitationButton({ invitationId, email }: Props) {
  return (
    <ConfirmDialog
      trigger={
        <Button variant="outline" size="sm" aria-label={`Thu hồi lời mời ${email}`}>
          Thu hồi
        </Button>
      }
      title={`Thu hồi lời mời gửi tới ${email}?`}
      description="Người này sẽ không còn đăng ký được với vai trò đã mời. Bạn có thể mời lại sau."
      action={revokeInvitationAction}
      fields={{ invitationId }}
      submitLabel="Thu hồi"
    />
  );
}
