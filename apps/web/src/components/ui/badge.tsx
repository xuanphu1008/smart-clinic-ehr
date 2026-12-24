import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center rounded-full px-3 py-1 text-sm font-semibold whitespace-nowrap",
  {
    variants: {
      variant: {
        soft: "bg-secondary text-secondary-foreground",
        now: "bg-primary text-primary-foreground",
        warning: "bg-warning-soft text-warning",
        destructive: "bg-destructive-soft text-destructive",
        neutral: "bg-muted text-foreground",
      },
    },
    defaultVariants: {
      variant: "soft",
    },
  }
)

function Badge({
  className,
  variant = "soft",
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return (
    <span
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
