"use client";

import { useActionState, useRef } from "react";
import type { Invitation } from "@smart-clinic/shared";
import { useFocusOnRemoval } from "@/components/focus-on-removal";
import { FormFieldset } from "@/components/form-fieldset";
import { FreshOnVisit } from "@/components/fresh-on-visit";
import { RowItem, RowList } from "@/components/row-list";
import { Button } from "@/components/ui/button";
import { respondInvitationAction } from "./member-actions";

export function Invitations({ invitations }: { invitations: Invitation[] }) {
  return (
    <FreshOnVisit>
      <InvitationList invitations={invitations} />
    </FreshOnVisit>
  );
}

function InvitationList({ invitations }: { invitations: Invitation[] }) {
  const [state, formAction] = useActionState(respondInvitationAction, {
    message: "",
  });

  const heading = useRef<HTMLHeadingElement>(null);
  useFocusOnRemoval(
    invitations.map((invitation) => invitation.id),
    () => (heading.current ?? document.getElementById("patient-title"))?.focus(),
  );

  if (invitations.length === 0 && !state.message) return null;

  return (
    <section className="flex flex-col gap-2">
      <h2 ref={heading} tabIndex={-1} className="text-xl font-semibold">
        Lời mời
      </h2>
      <div role="alert" className="text-sm text-destructive">
        {state.message}
      </div>
      <RowList>
        {invitations.map((invitation) => (
          <RowItem key={invitation.id}>
            <form action={formAction} className="flex w-full flex-col gap-3">
              <input type="hidden" name="invitationId" value={invitation.id} />
              <p className="[overflow-wrap:anywhere]">
                <strong>{invitation.ownerFullName}</strong> mời bạn xem hồ sơ{" "}
                <strong>{invitation.profileFullName}</strong>.
              </p>
              <p className="text-sm text-muted-foreground">
                Chấp nhận nghĩa là bạn xem được toàn bộ dữ liệu sức khỏe của
                hồ sơ này, không sửa được.
              </p>
              <FormFieldset state={state}>
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    type="submit"
                    name="decision"
                    value="decline"
                    variant="outline"
                    aria-label={`Từ chối lời mời xem hồ sơ ${invitation.profileFullName}`}
                  >
                    Từ chối
                  </Button>
                  <Button
                    type="submit"
                    name="decision"
                    value="accept"
                    aria-label={`Chấp nhận lời mời xem hồ sơ ${invitation.profileFullName}`}
                  >
                    Chấp nhận
                  </Button>
                </div>
              </FormFieldset>
            </form>
          </RowItem>
        ))}
      </RowList>
    </section>
  );
}
