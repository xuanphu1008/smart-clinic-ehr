"use client";

import { GENDER_LABELS, type ProfileSummary, RELATIONSHIP_LABELS } from "@smart-clinic/shared";
import { useActionState, useState } from "react";
import { Row } from "@/components/detail-row";
import { FreshOnVisit } from "@/components/fresh-on-visit";
import { SearchPicker } from "@/components/search-picker";
import { SubmitButton } from "@/components/submit-button";
import { Field } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { formatDate } from "@/lib/format";
import { keepOnFailure, keepTyped } from "@/lib/keep-on-failure";
import { linkProfileAction, searchAccountsAction } from "./actions";

const phoneText = (profile: ProfileSummary) => profile.phone ?? "Chưa có số điện thoại";

function describe(account: ProfileSummary) {
  return { key: account.id, label: `${account.fullName} · ${formatDate(account.dateOfBirth)} · ${phoneText(account)}` };
}

function Compared({ title, profile }: { title: string; profile: ProfileSummary }) {
  return (
    <section aria-label={title} className="flex flex-col gap-2 rounded-xl border bg-card p-4">
      <h2 className="font-semibold">{title}</h2>
      <dl className="flex flex-col gap-1">
        <Row label="Họ và tên" value={profile.fullName} />
        <Row label="Ngày sinh" value={formatDate(profile.dateOfBirth)} />
        <Row label="Giới tính" value={GENDER_LABELS[profile.gender]} />
        <Row label="Số điện thoại" value={phoneText(profile)} />
      </dl>
    </section>
  );
}

export function LinkForm({ walkIn }: { walkIn: ProfileSummary }) {
  return (
    <FreshOnVisit>
      <LinkFields key={walkIn.id} walkIn={walkIn} />
    </FreshOnVisit>
  );
}

function LinkFields({ walkIn }: { walkIn: ProfileSummary }) {
  const [account, setAccount] = useState<ProfileSummary | null>(null);

  return (
    <div className="flex flex-col gap-4">
      <Field>
        <Label htmlFor="link-account">Tìm tài khoản theo họ tên hoặc số điện thoại</Label>
        <SearchPicker
          id="link-account"
          search={searchAccountsAction}
          describe={describe}
          onPick={setAccount}
          emptyText="Không tìm thấy tài khoản nào."
        />
      </Field>
      {account && <LinkRequest key={account.id} walkIn={walkIn} account={account} />}
    </div>
  );
}

function LinkRequest({ walkIn, account }: { walkIn: ProfileSummary; account: ProfileSummary }) {
  const [state, formAction] = useActionState(keepOnFailure(linkProfileAction), { message: "" });

  return (
    <form action={formAction} onReset={keepTyped} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="profileId" value={walkIn.id} />
      <input type="hidden" name="accountProfileId" value={account.id} />
      <Field>
        <Label htmlFor="link-relationship">Người trong hồ sơ vãng lai là gì của chủ tài khoản</Label>
        <NativeSelect id="link-relationship" name="relationship" required defaultValue="" className="w-full">
          <NativeSelectOption value="">Chọn quan hệ</NativeSelectOption>
          {Object.entries(RELATIONSHIP_LABELS).map(([value, label]) => (
            <NativeSelectOption key={value} value={value}>
              {label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Compared title="Hồ sơ vãng lai" profile={walkIn} />
        <Compared title="Chủ tài khoản" profile={account} />
      </div>
      <p className="rounded-lg bg-warning-soft p-3 text-warning">
        Đối chiếu giấy tờ tùy thân trước khi gắn. Chủ tài khoản sẽ xem được toàn bộ kết quả khám của hồ sơ vãng lai.
      </p>
      <div role="alert" className="text-sm text-destructive">
        {state.message}
      </div>
      <div>
        <SubmitButton size="lg">Gắn hồ sơ</SubmitButton>
      </div>
    </form>
  );
}
