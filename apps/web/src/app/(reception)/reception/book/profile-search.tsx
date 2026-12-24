import type { ProfileSummary } from "@smart-clinic/shared";
import { RowItem, RowLink, RowList } from "@/components/row-list";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDate } from "@/lib/format";

export function ProfileSearchForm({ query, results }: { query: string; results: ProfileSummary[] }) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:p-6">
      <h2 className="text-xl font-semibold">Tìm hồ sơ</h2>
      <form method="get" className="flex flex-wrap items-end gap-2">
        <Field className="min-w-0 flex-1">
          <Label htmlFor="reception-profile-search">Họ tên hoặc số điện thoại</Label>
          <Input id="reception-profile-search" name="q" autoComplete="off" defaultValue={query} />
        </Field>
        <Button type="submit">Tìm</Button>
      </form>
      {query && (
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
              </RowLink>
            ))
          )}
        </RowList>
      )}
    </div>
  );
}
