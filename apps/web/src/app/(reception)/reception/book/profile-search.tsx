"use client";

import { useActionState } from "react";
import { FreshOnVisit } from "@/components/fresh-on-visit";
import { RowItem, RowLink, RowList } from "@/components/row-list";
import { SubmitButton } from "@/components/submit-button";
import { Badge } from "@/components/ui/badge";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDate } from "@/lib/format";
import { searchProfilesAction } from "./actions";

export function ProfileSearchForm() {
  return (
    <FreshOnVisit>
      <ProfileSearchFields />
    </FreshOnVisit>
  );
}

function ProfileSearchFields() {
  const [{ message, query, results }, formAction] = useActionState(searchProfilesAction, { message: "", query: "", results: [] });

  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:p-6">
      <h2 className="text-xl font-semibold">Tìm hồ sơ</h2>
      <form action={formAction} className="flex flex-wrap items-end gap-2">
        <Field className="min-w-0 flex-1">
          <Label htmlFor="reception-profile-search">Họ tên hoặc số điện thoại</Label>
          <Input id="reception-profile-search" name="q" autoComplete="off" defaultValue={query} />
        </Field>
        <SubmitButton>Tìm</SubmitButton>
      </form>
      <div role="alert" className="text-sm text-destructive">
        {message}
      </div>
      <p role="status" className="sr-only">
        {query && !message ? `Tìm thấy ${results.length} hồ sơ.` : ""}
      </p>
      {query && !message && (
        <RowList>
          {results.length === 0 ? (
            <RowItem className="text-sm text-muted-foreground">Không tìm thấy hồ sơ nào.</RowItem>
          ) : (
            results.map((profile) => (
              <RowLink key={profile.id} href={`/reception/book?profile=${profile.id}`}>
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  <span className="font-medium">{profile.fullName}</span>
                  <br />
                  <span className="text-sm text-muted-foreground">
                    {formatDate(profile.dateOfBirth)} · {profile.phone ?? "Chưa có số điện thoại"}
                  </span>
                </span>
                {profile.isWalkIn && <Badge variant="neutral">Vãng lai</Badge>}
              </RowLink>
            ))
          )}
        </RowList>
      )}
    </div>
  );
}
