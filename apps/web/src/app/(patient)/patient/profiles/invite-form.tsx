"use client";

import { useActionState } from "react";
import { FormFieldset } from "@/components/form-fieldset";
import { FreshOnVisit } from "@/components/fresh-on-visit";
import { SubmitButton } from "@/components/submit-button";
import { useFieldIds } from "@/components/use-field-ids";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { inviteMemberAction } from "./member-actions";

type Props = { profileId: string; memberEmails: string[] };

export function InviteForm(props: Props) {
  return (
    <FreshOnVisit>
      <InviteFields {...props} />
    </FreshOnVisit>
  );
}

function InviteFields({ profileId, memberEmails }: Props) {
  const [state, formAction] = useActionState(inviteMemberAction, {
    message: "",
    errors: {},
    values: { email: "" },
    sentTo: "",
  });
  const { fieldId, errorProps, errorText } = useFieldIds<{ email: string }>(
    state.errors,
  );

  return (
    <form action={formAction} noValidate>
      <FormFieldset state={state}>
        <input type="hidden" name="profileId" value={profileId} />
        <div role="alert" className="text-sm text-destructive">
          {state.message}
        </div>
        <div role="status" className="text-sm text-muted-foreground [overflow-wrap:anywhere]">
          {state.sentTo &&
            memberEmails.some(
              (email) => email.toLowerCase() === state.sentTo.toLowerCase(),
            ) &&
            `Đã gửi lời mời tới ${state.sentTo}.`}
        </div>
        <Field>
          <Label htmlFor={fieldId("email")}>Email người được mời</Label>
          <Input
            id={fieldId("email")}
            name="email"
            type="email"
            autoComplete="off"
            required
            defaultValue={state.values.email}
            {...errorProps("email")}
          />
          {errorText("email")}
        </Field>
        <div>
          <SubmitButton size="lg">Gửi lời mời</SubmitButton>
        </div>
      </FormFieldset>
    </form>
  );
}
