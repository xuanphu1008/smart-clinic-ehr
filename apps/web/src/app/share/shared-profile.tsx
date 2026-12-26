"use client";

import {
  BLOOD_TYPE_LABELS,
  formatVietnamTime,
  isShareToken,
  sameName,
  SEVERITY_LABELS,
  viewSharedProfile,
  type SharedProfileResult,
} from "@smart-clinic/shared";
import { useEffect, useMemo, useRef } from "react";
import { Row } from "@/components/detail-row";
import { HashLookup } from "@/components/hash-lookup";
import { MedicationList } from "@/components/medication-list";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useExpiry } from "@/components/use-expiry";

const WRAP = "whitespace-normal text-left [overflow-wrap:anywhere]";

const lookup = (token: string) =>
  viewSharedProfile({
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL!,
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    token,
  });

export function SharedProfileView() {
  return (
    <HashLookup
      isValid={isShareToken}
      lookup={lookup}
      invalidMessage="Liên kết không hợp lệ, đã hết hạn hoặc đã bị thu hồi. Vui lòng xin người bệnh liên kết mới."
      intro="Bạn được chia sẻ bản tóm tắt hồ sơ sức khỏe của một người bệnh. Mỗi lần bấm nút dưới đây được ghi nhận là một lượt xem."
      buttonLabel="Xem hồ sơ"
    >
      {(result, invalidate) => <Summary result={result} onExpire={invalidate} />}
    </HashLookup>
  );
}

function Summary({
  result,
  onExpire,
}: {
  result: Extract<SharedProfileResult, { status: "OK" }>;
  onExpire: () => void;
}) {
  const { profile, expiresAt, expiresInSeconds } = result;
  const countdown = useMemo(() => ({ seconds: expiresInSeconds }), [expiresInSeconds]);
  useExpiry(countdown, onExpire);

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
              className="[overflow-wrap:anywhere]"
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
                    <Badge variant="neutral">
                      {SEVERITY_LABELS[allergy.severity]}
                    </Badge>
                  )}
                  {allergy.ingredientName !== null &&
                    !sameName(allergy.ingredientName, allergy.allergenText) && (
                      <Badge variant="neutral" className={WRAP}>
                        Hoạt chất: {allergy.ingredientName}
                      </Badge>
                    )}
                  {allergy.source === "DOCTOR" && (
                    <Badge variant="neutral">Bác sĩ ghi</Badge>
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
                    <Badge variant="neutral">{condition.icd10Code}</Badge>
                  )}
                  {condition.source === "DOCTOR" && (
                    <Badge variant="neutral">Bác sĩ ghi</Badge>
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
      <Section title="Thuốc đang dùng">
        {profile.medications.length === 0 ? (
          <p>Không có đơn nào còn hiệu lực trong hệ thống.</p>
        ) : (
          <>
            <p className="mb-3 text-sm text-muted-foreground">
              Chỉ gồm thuốc trong đơn của phòng khám, có thể chưa đủ.
            </p>
            <MedicationList medications={profile.medications} />
          </>
        )}
      </Section>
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
