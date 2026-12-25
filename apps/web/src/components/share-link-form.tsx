"use client";

import { formatVietnamTime } from "@smart-clinic/shared";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { FormFieldset } from "@/components/form-fieldset";
import { FreshOnVisit } from "@/components/fresh-on-visit";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useExpiry } from "@/components/use-expiry";
import { useFieldIds } from "@/components/use-field-ids";
import {
  createShareLinkAction,
  type CreateLinkResult,
} from "@/app/(patient)/patient/profiles/share-actions";

const QR_TITLE = "Mã QR của liên kết chia sẻ";
const COPY_FAILED = "Không sao chép được. Hãy chọn địa chỉ rồi sao chép thủ công.";

type Props = { profileId: string; liveLinkIds: string[] };

export function ShareLinkForm(props: Props) {
  return (
    <FreshOnVisit>
      <ShareLinkFields {...props} />
    </FreshOnVisit>
  );
}

const NOTHING: CreateLinkResult = {
  message: "",
  id: "",
  token: "",
  expiresAt: "",
  expiresInSeconds: 0,
};

function ShareLinkFields({ profileId, liveLinkIds }: Props) {
  const [state, setState] = useState(NOTHING);
  const [hiddenToken, setHiddenToken] = useState("");
  const { fieldId } = useFieldIds<{ minutes: string }>({});

  useLayoutEffect(() => () => setHiddenToken(state.token), [state.token]);

  async function create(formData: FormData) {
    setState(await createShareLinkAction(formData));
  }

  return (
    <div className="flex flex-col gap-4">
      <form action={create} noValidate>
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
              <Label key={value} htmlFor={fieldId(`minutes-${value}`)} className="min-h-11">
                <input
                  id={fieldId(`minutes-${value}`)}
                  type="radio"
                  name="minutes"
                  value={value}
                  defaultChecked={value === "30"}
                  className="size-5 accent-primary"
                />
                {text}
              </Label>
            ))}
          </fieldset>
          <div>
            <SubmitButton size="lg" variant="secondary">Tạo liên kết</SubmitButton>
          </div>
        </FormFieldset>
      </form>
      {state.token &&
        state.token !== hiddenToken &&
        liveLinkIds.includes(state.id) && (
        <CreatedLink
          key={state.token}
          token={state.token}
          expiresAt={state.expiresAt}
          expiresInSeconds={state.expiresInSeconds}
        />
      )}
    </div>
  );
}

function CreatedLink({
  token,
  expiresAt,
  expiresInSeconds,
}: {
  token: string;
  expiresAt: string;
  expiresInSeconds: number;
}) {
  const address = `${window.location.origin}/share#${token}`;
  const heading = useRef<HTMLHeadingElement>(null);
  const [copy, setCopy] = useState("");
  const [expired, setExpired] = useState(false);
  const { fieldId } = useFieldIds<{ address: string }>({});

  const [countdown] = useState({ seconds: expiresInSeconds });
  useExpiry(countdown, () => setExpired(true));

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

  if (expired) return null;

  return (
    <section className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:p-6">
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
      <div className="w-fit max-w-full rounded-xl bg-white">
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
