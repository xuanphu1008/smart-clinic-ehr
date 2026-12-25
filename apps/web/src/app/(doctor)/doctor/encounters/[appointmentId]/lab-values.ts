export type LabValues = Record<string, string>;

export function labValues(formData: FormData): LabValues {
  const names = formData.getAll("code").flatMap((code) => [`value:${code}`, `refLow:${code}`, `refHigh:${code}`]);
  return Object.fromEntries([...names, "removeFile"].map((name) => [name, String(formData.get(name) ?? "")]));
}
