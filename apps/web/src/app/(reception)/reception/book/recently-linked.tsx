"use client";

import { type LinkedProfile, RELATIONSHIP_LABELS } from "@smart-clinic/shared";
import { useId } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { RowItem, RowList } from "@/components/row-list";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { unlinkProfileAction } from "./actions";

export function RecentlyLinked({ profiles }: { profiles: LinkedProfile[] }) {
  if (profiles.length === 0) return null;

  return (
    <section aria-labelledby="recently-linked" className="flex flex-col gap-2">
      <h2 id="recently-linked" className="text-xl font-semibold">
        Vừa gắn trong 24 giờ
      </h2>
      <RowList>
        {profiles.map((profile) => (
          <LinkedRow key={profile.id} profile={profile} />
        ))}
      </RowList>
    </section>
  );
}

function LinkedRow({ profile }: { profile: LinkedProfile }) {
  const phoneId = useId();

  return (
    <RowItem>
      <span className="min-w-0 flex-1 basis-40 [overflow-wrap:anywhere]">
        <span className="block font-medium">{profile.fullName}</span>
        <span className="block text-sm text-muted-foreground">
          Tài khoản: {profile.accountName} · Quan hệ: {RELATIONSHIP_LABELS[profile.relationship]}
        </span>
      </span>
      <ConfirmDialog
        trigger={
          <Button variant="ghost" size="sm" className="px-3 text-destructive">
            Gỡ ra
          </Button>
        }
        title={`Gỡ hồ sơ ${profile.fullName} khỏi tài khoản?`}
        description="Tài khoản và những người được mời sẽ không xem được hồ sơ này nữa. Những gì họ đã xem thì không lấy lại được."
        action={unlinkProfileAction}
        fields={{ profileId: profile.id }}
        submitLabel="Gỡ ra"
      >
        {!profile.phone && (
          <Field>
            <Label htmlFor={phoneId}>Số điện thoại của khách</Label>
            <Input id={phoneId} name="phone" type="tel" autoComplete="off" required />
          </Field>
        )}
      </ConfirmDialog>
    </RowItem>
  );
}
