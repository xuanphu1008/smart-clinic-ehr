import { cn } from "cn";
import Link from "next/link";

export function RowList({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul className={cn("divide-y rounded-xl border bg-card empty:hidden", className)} {...props} />;
}

export function RowItem({ className, ...props }: React.ComponentProps<"li">) {
  return <li className={cn("flex flex-wrap items-center justify-between gap-3 px-4 py-3", className)} {...props} />;
}

export function RowLink({ className, ...props }: React.ComponentProps<typeof Link>) {
  return (
    <li className="group/row">
      <Link
        className={cn(
          "flex min-h-14 flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors group-first/row:rounded-t-xl group-last/row:rounded-b-xl hover:bg-muted/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
          className
        )}
        {...props}
      />
    </li>
  );
}
