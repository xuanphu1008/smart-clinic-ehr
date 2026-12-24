import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-full border border-transparent bg-clip-padding font-medium whitespace-nowrap transition-colors select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-[color-mix(in_srgb,var(--primary),var(--foreground)_12%)] active:bg-[color-mix(in_srgb,var(--primary),var(--foreground)_24%)]",
        outline: "border-input bg-card hover:bg-muted active:bg-[color-mix(in_srgb,var(--muted),var(--foreground)_10%)]",
        secondary: "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_srgb,var(--secondary),var(--foreground)_6%)] active:bg-[color-mix(in_srgb,var(--secondary),var(--foreground)_12%)]",
        ghost: "hover:bg-muted active:bg-[color-mix(in_srgb,var(--muted),var(--foreground)_10%)]",
        destructive: "bg-destructive-soft text-destructive hover:bg-[color-mix(in_srgb,var(--destructive-soft),var(--destructive)_10%)] active:bg-[color-mix(in_srgb,var(--destructive-soft),var(--destructive)_20%)]",
        mint: "bg-mint text-mint-foreground hover:bg-[color-mix(in_srgb,var(--mint),var(--mint-foreground)_12%)] focus-visible:outline-mint active:bg-[color-mix(in_srgb,var(--mint),var(--mint-foreground)_24%)]",
        frost: "bg-white/14 text-deep-foreground hover:bg-white/22 focus-visible:outline-mint active:bg-white/30",
        link: "text-primary underline-offset-4 hover:underline active:text-foreground",
      },
      size: {
        default: "h-12 gap-2 px-6 text-base",
        sm: "h-10 gap-2 px-4 text-sm",
        lg: "h-12 gap-2 px-6 text-base",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
