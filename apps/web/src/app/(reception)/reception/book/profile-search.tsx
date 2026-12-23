import type { ProfileSummary } from "@smart-clinic/shared";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ProfileSearchForm({ query, results }: { query: string; results: ProfileSummary[] }) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border bg-card p-4">
      <h2 className="text-lg font-semibold">Tìm hồ sơ</h2>
      <form method="get" className="flex flex-wrap items-end gap-2">
        <Field className="min-w-0 flex-1">
          <Label htmlFor="reception-profile-search">Họ tên hoặc số điện thoại</Label>
          <Input id="reception-profile-search" name="q" autoComplete="off" defaultValue={query} />
        </Field>
        <Button type="submit">Tìm</Button>
      </form>
      {query && (
        <ul className="flex flex-col gap-2">
          {results.length === 0 ? (
            <li className="text-sm text-muted-foreground">Không tìm thấy hồ sơ nào.</li>
          ) : (
            results.map((profile) => (
              <li key={profile.id}>
                <Link
                  href={`/reception/book?profile=${profile.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-background p-3 hover:bg-muted"
                >
                  <span className="min-w-0 [overflow-wrap:anywhere]">
                    <span className="font-medium">{profile.fullName}</span>
                    <br />
                    <span className="text-sm text-muted-foreground">
                      {profile.dateOfBirth} · {profile.phone ?? "Chưa có số điện thoại"}
                    </span>
                  </span>
                </Link>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
