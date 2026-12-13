"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";

export function SubmitButton({
  children,
  disabled,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "type">) {
  const { pending } = useFormStatus();

  return (
    <Button {...props} type="submit" disabled={pending || disabled}>
      {children}
    </Button>
  );
}
