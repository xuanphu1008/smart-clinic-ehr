import { useId } from "react";

export function useFieldIds<V>(errors: Partial<Record<keyof V, string>>) {
  const formId = useId();
  const fieldId = (name: string) => `${formId}-${name}`;
  const errorProps = (name: keyof V & string) => ({
    "aria-invalid": name in errors,
    "aria-describedby": name in errors ? fieldId(`${name}-error`) : undefined,
  });
  const errorText = (name: keyof V & string) =>
    errors[name] && (
      <p id={fieldId(`${name}-error`)} className="text-sm text-destructive">
        {errors[name]}
      </p>
    );
  return { fieldId, errorProps, errorText };
}
