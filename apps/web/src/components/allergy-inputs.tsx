"use client";

import { SEVERITY_LABELS } from "@smart-clinic/shared";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useFieldIds } from "@/components/use-field-ids";
import type { FormState } from "@/lib/form";

export type AllergyValues = {
  ingredientId: string;
  allergenText: string;
  reaction: string;
  severity: string;
};

export function AllergyInputs({
  values,
  errors,
  ingredients,
}: {
  values: AllergyValues;
  errors: FormState<AllergyValues>["errors"];
  ingredients: { id: string; name: string }[];
}) {
  const { fieldId, errorProps, errorText } = useFieldIds<AllergyValues>(errors);

  return (
    <>
      <Field>
        <Label htmlFor={fieldId("ingredientId")}>Hoạt chất</Label>
        <NativeSelect
          key={values.ingredientId}
          id={fieldId("ingredientId")}
          name="ingredientId"
          defaultValue={values.ingredientId}
          className="w-full"
          {...errorProps("ingredientId")}
        >
          <NativeSelectOption value="">
            Không có trong danh sách
          </NativeSelectOption>
          {ingredients.map(({ id, name }) => (
            <NativeSelectOption key={id} value={id}>
              {name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        {errorText("ingredientId")}
      </Field>
      <Field>
        <Label htmlFor={fieldId("allergenText")}>Mô tả</Label>
        <Input
          id={fieldId("allergenText")}
          name="allergenText"
          autoComplete="off"
          defaultValue={values.allergenText}
          {...errorProps("allergenText")}
        />
        {errorText("allergenText")}
      </Field>
      <Field>
        <Label htmlFor={fieldId("reaction")}>Phản ứng (không bắt buộc)</Label>
        <Input
          id={fieldId("reaction")}
          name="reaction"
          autoComplete="off"
          defaultValue={values.reaction}
          {...errorProps("reaction")}
        />
        {errorText("reaction")}
      </Field>
      <Field>
        <Label htmlFor={fieldId("severity")}>Mức độ</Label>
        <NativeSelect
          key={values.severity}
          id={fieldId("severity")}
          name="severity"
          defaultValue={values.severity}
          className="w-full"
          {...errorProps("severity")}
        >
          <NativeSelectOption value="">Chưa rõ</NativeSelectOption>
          {Object.entries(SEVERITY_LABELS).map(([value, label]) => (
            <NativeSelectOption key={value} value={value}>
              {label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        {errorText("severity")}
      </Field>
    </>
  );
}
