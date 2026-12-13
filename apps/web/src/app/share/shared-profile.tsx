"use client";

import {
  BLOOD_TYPE_LABELS,
  formatVietnamTime,
  isShareToken,
  sameName,
  SEVERITY_LABELS,
  viewSharedProfile,
  type SharedProfile,
  type SharedProfileResult,
} from "@smart-clinic/shared";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useExpiry } from "@/components/use-expiry";

const MESSAGES = {
  INVALID:
    "Liên kết không hợp lệ, đã hết hạn hoặc đã bị thu hồi. Vui lòng xin người bệnh liên kết mới.",
  RATE_LIMITED:
    "Mạng của bạn đã thử sai quá nhiều lần. Vui lòng thử lại sau 15 phút.",
  UNAVAILABLE: "Chưa tải được lúc này. Vui lòng thử lại.",
};

const WRAP = "h-auto whitespace-normal text-left [overflow-wrap:anywhere]";

const subscribe = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
};
const readHash = () => window.location.hash.slice(1);
const beforeHydration = () => null;

export function SharedProfileView() {
  const hash = useSyncExternalStore(subscribe, readHash, beforeHydration);

  if (hash === null) return <p>Đang tải…</p>;
  return <Viewer key={hash} token={hash} />;
}

function Viewer({ token }: { token: string }) {
  const [result, setResult] = useState<SharedProfileResult | null>(null);
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const messageRef = useRef<HTMLParagraphElement>(null);
  const generation = useRef(0);
  const countdown = useMemo(
    () => (result?.status === "OK" ? { seconds: result.expiresInSeconds } : null),
    [result],
  );

  useExpiry(countdown, () => setResult({ status: "INVALID" }));

  useEffect(() => {
    const clear = () => {
      generation.current += 1;
      busy.current = false;
      flushSync(() => {
        setResult(null);
        setPending(false);
      });
    };
    window.addEventListener("pagehide", clear);
    return () => window.removeEventListener("pagehide", clear);
  }, []);

  useEffect(() => {
    if (result && result.status !== "OK") messageRef.current?.focus();
  }, [result]);

  async function load() {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    const mine = generation.current;
    const answer = await viewSharedProfile({
      supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL!,
      publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      token,
    });
    if (mine !== generation.current) return;
    setResult(answer);
    setPending(false);
    busy.current = false;
  }

  if (result?.status === "OK") {
    return <Summary profile={result.profile} expiresAt={result.expiresAt} />;
  }

  const status = isShareToken(token) ? result?.status : "INVALID";
  const message = status ? MESSAGES[status] : "";

  return (
    <div className="flex flex-col gap-4">
      {message && (
        <p
          ref={messageRef}
          tabIndex={-1}
          role="alert"
          className="text-destructive outline-none"
        >
          {message}
        </p>
      )}
      {status !== "INVALID" && (
        <>
          {!message && (
            <p>
              Bạn được chia sẻ bản tóm tắt hồ sơ sức khỏe của một người bệnh.
              Mỗi lần bấm nút dưới đây được ghi nhận là một lượt xem.
            </p>
          )}
          <div>
            <Button size="lg" onClick={load} disabled={pending}>
              Xem hồ sơ
            </Button>
          </div>
          <p role="status" className="text-sm text-muted-foreground">
            {pending && "Đang tải…"}
          </p>
        </>
      )}
    </div>
  );
}

function Summary({
  profile,
  expiresAt,
}: {
  profile: SharedProfile;
  expiresAt: string;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);

  const selfReported =
    profile.bloodType !== "UNKNOWN" ||
    [...profile.allergies, ...profile.conditions].some(
      (item) => item.source === "SELF_REPORTED",
    );

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>
            <h2
              ref={heading}
              tabIndex={-1}
              className="text-lg [overflow-wrap:anywhere]"
            >
              {profile.fullName}
            </h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="flex flex-col gap-2">
            <Row label="Năm sinh" value={String(profile.birthYear)} />
            <Row label="Nhóm máu" value={BLOOD_TYPE_LABELS[profile.bloodType]} />
          </dl>
        </CardContent>
      </Card>
      <Section title="Dị ứng">
        {profile.allergies.length === 0 ? (
          <p>Chưa khai báo. Không có nghĩa là không dị ứng.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {profile.allergies.map((allergy, index) => (
              <li key={index} className="flex flex-col gap-1">
                <span className="[overflow-wrap:anywhere]">
                  {allergy.allergenText}
                </span>
                <div className="flex flex-wrap gap-1">
                  {allergy.severity && (
                    <Badge variant="secondary">
                      {SEVERITY_LABELS[allergy.severity]}
                    </Badge>
                  )}
                  {allergy.ingredientName !== null &&
                    !sameName(allergy.ingredientName, allergy.allergenText) && (
                      <Badge variant="outline" className={WRAP}>
                        Hoạt chất: {allergy.ingredientName}
                      </Badge>
                    )}
                  {allergy.source === "DOCTOR" && (
                    <Badge variant="outline">Bác sĩ ghi</Badge>
                  )}
                </div>
                {allergy.reaction && (
                  <span className="text-muted-foreground [overflow-wrap:anywhere]">
                    {allergy.reaction}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Section title="Bệnh nền">
        {profile.conditions.length === 0 ? (
          <p>Chưa khai báo.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {profile.conditions.map((condition, index) => (
              <li key={index} className="flex flex-col gap-1">
                <span className="[overflow-wrap:anywhere]">
                  {condition.conditionText}
                </span>
                <div className="flex flex-wrap gap-1">
                  {condition.icd10Code && (
                    <Badge variant="secondary">{condition.icd10Code}</Badge>
                  )}
                  {condition.source === "DOCTOR" && (
                    <Badge variant="outline">Bác sĩ ghi</Badge>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>
      {selfReported && (
        <p className="text-sm">
          Thông tin do người bệnh tự khai, chưa được cơ sở y tế xác nhận.
        </p>
      )}
      <p className="text-sm text-muted-foreground">
        Hết hạn lúc {formatVietnamTime(expiresAt)}
      </p>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-wrap justify-between gap-x-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 [overflow-wrap:anywhere]">{value}</dd>
    </div>
  );
}
