"use client";

import { formatVietnamTime } from "@smart-clinic/shared";
import { QRCodeSVG } from "qrcode.react";
import { useActionState, useEffect, useLayoutEffect, useRef, useState } from "react";
import { FormFieldset } from "@/components/form-fieldset";
import { FreshOnVisit } from "@/components/fresh-on-visit";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFieldIds } from "@/components/use-field-ids";
import {
  createShareLinkAction,
  type CreateLinkState,
} from "@/app/(patient)/patient/profiles/share-actions";

const QR_TITLE = "Mã QR của liên kết chia sẻ";
const COPY_FAILED = "Không sao chép được. Hãy chọn địa chỉ rồi sao chép thủ công.";

export function ShareLinkForm({ profileId }: { profileId: string }) {
  return (
    <FreshOnVisit>
      <ShareLinkFields profileId={profileId} />
    </FreshOnVisit>
  );
}

function ShareLinkFields({ profileId }: { profileId: string }) {
  const [state, formAction] = useActionState<CreateLinkState, FormData>(
    createShareLinkAction,
    { message: "", token: "", expiresAt: "" },
  );
  const [hiddenToken, setHiddenToken] = useState("");
  const { fieldId } = useFieldIds<{ minutes: string }>({});

  useLayoutEffect(() => () => setHiddenToken(state.token), [state.token]);

  return (
    <div className="flex flex-col gap-4">
      <form action={formAction} noValidate>
        <FormFieldset state={state}>
          <input type="hidden" name="profileId" value={profileId} />
          <div role="alert" className="text-sm text-destructive">
            {state.message}
          </div>
          <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
            <legend className="text-sm font-medium">Thời hạn liên kết</legend>
            {[
              ["30", "30 phút"],
              ["1440", "24 giờ"],
            ].map(([value, text]) => (
              <div key={value} className="flex items-center gap-2">
                <input
                  id={fieldId(`minutes-${value}`)}
                  type="radio"
                  name="minutes"
                  value={value}
                  defaultChecked={value === "30"}
                  className="size-4 accent-primary"
                />
                <Label htmlFor={fieldId(`minutes-${value}`)}>{text}</Label>
              </div>
            ))}
          </fieldset>
          <div>
            <SubmitButton size="lg">Tạo liên kết</SubmitButton>
          </div>
        </FormFieldset>
      </form>
      {state.token && state.token !== hiddenToken && (
        <CreatedLink
          key={state.token}
          token={state.token}
          expiresAt={state.expiresAt}
        />
      )}
    </div>
  );
}

function CreatedLink({
  token,
  expiresAt,
}: {
  token: string;
  expiresAt: string;
}) {
  const address = `${window.location.origin}/share#${token}`;
  const heading = useRef<HTMLHeadingElement>(null);
  const [copy, setCopy] = useState("");
  const { fieldId } = useFieldIds<{ address: string }>({});

  useEffect(() => {
    heading.current?.focus();
  }, []);

  async function copyAddress() {
    try {
      await navigator.clipboard.writeText(address);
      setCopy("Đã sao chép.");
    } catch {
      setCopy(COPY_FAILED);
    }
  }

  return (
    <section className="flex flex-col gap-3 rounded-lg border bg-card p-4">
      <h3 ref={heading} tabIndex={-1} className="font-semibold">
        Liên kết đã tạo
      </h3>
      <p className="text-sm">
        Liên kết chỉ hiện một lần. Ai có liên kết đều xem được bản tóm tắt.
      </p>
      <p className="text-sm text-muted-foreground">
        Hết hạn lúc {formatVietnamTime(expiresAt)}
      </p>
      <Field>
        <Label htmlFor={fieldId("address")}>Địa chỉ liên kết</Label>
        <div className="flex gap-2">
          <Input
            id={fieldId("address")}
            readOnly
            value={address}
            onFocus={(event) => event.currentTarget.select()}
            onClick={(event) => event.currentTarget.select()}
          />
          <Button type="button" variant="outline" onClick={copyAddress}>
            Sao chép
          </Button>
        </div>
        <div role="status" className="text-sm text-muted-foreground">
          {copy}
        </div>
      </Field>
      <div className="w-fit max-w-full">
        <QRCodeSVG
          value={address}
          title={QR_TITLE}
          size={208}
          level="M"
          marginSize={4}
          bgColor="#ffffff"
          fgColor="#000000"
          className="h-auto max-w-full"
        />
      </div>
    </section>
  );
}
