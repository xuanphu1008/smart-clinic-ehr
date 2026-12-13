export const INVALID = "Vui lòng kiểm tra lại các ô được báo lỗi.";
export const GONE = "Mục này không còn. Vui lòng tải lại trang.";

export type FormState<V> = {
  message: string;
  errors: Partial<Record<keyof V, string>>;
  values: V;
};

export function fieldErrors<V>(
  issues: readonly { path: readonly PropertyKey[]; message: string }[],
): Partial<Record<keyof V, string>> {
  const errors: Partial<Record<keyof V, string>> = {};
  for (const { path, message } of issues) {
    errors[path[0] as keyof V] ??= message;
  }
  return errors;
}

export function badInputErrors<V>(
  formData: FormData,
  messages: Partial<Record<keyof V, string>>,
): Partial<Record<keyof V, string>> {
  const errors: Partial<Record<keyof V, string>> = {};
  for (const name of Object.keys(messages) as (keyof V & string)[]) {
    if (formData.get(`badInput:${name}`) === "1") errors[name] = messages[name];
  }
  return errors;
}
