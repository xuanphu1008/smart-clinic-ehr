import { CalendarCheck, HeartPulse, Link2 } from "lucide-react";

const HIGHLIGHTS = [
  { Icon: CalendarCheck, text: "Chọn bác sĩ, chọn giờ, có số thứ tự khi đến quầy" },
  { Icon: HeartPulse, text: "Dị ứng và bệnh nền luôn sẵn cho bác sĩ" },
  { Icon: Link2, text: "Chia sẻ hồ sơ bằng liên kết có hạn" },
];

export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 lg:grid lg:grid-cols-2">
      <div className="hidden lg:block">
        <div className="sticky top-4 m-4 flex h-[calc(100svh-2rem)] flex-col justify-center gap-8 overflow-y-auto rounded-2xl bg-deep p-12 text-deep-foreground">
          <p className="text-xl font-semibold">Smart Clinic</p>
          <p className="text-title">Đặt khám và hồ sơ sức khỏe của cả nhà ở một nơi.</p>
          <ul className="flex flex-col gap-3 text-deep-muted">
            {HIGHLIGHTS.map(({ Icon, text }) => (
              <li key={text} className="flex items-center gap-3">
                <Icon aria-hidden className="size-6 shrink-0 text-mint" />
                {text}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <main className="flex w-full min-w-0 flex-col items-center px-6 py-12 lg:justify-center">
        <div className="flex w-full max-w-md flex-col gap-6">{children}</div>
      </main>
    </div>
  );
}
