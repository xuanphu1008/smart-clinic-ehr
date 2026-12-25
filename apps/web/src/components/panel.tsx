import { Card, CardContent } from "@/components/ui/card";

export function Panel({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Card role="region" aria-label={title} className={className}>
      <CardContent className="flex flex-col gap-4">{children}</CardContent>
    </Card>
  );
}
