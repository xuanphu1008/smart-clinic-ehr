"use client";

import {
  type DrugMatch,
  formatDecimal,
  MEAL_RELATION_LABELS,
  type Prescription,
  type PrescriptionItemInput,
  type PrescriptionSafety,
  SUGGESTED_TIME_SLOTS,
  suggestedTotal,
} from "@smart-clinic/shared";
import { startTransition, useActionState, useEffect, useState } from "react";
import { FormFieldset } from "@/components/form-fieldset";
import { FreshOnVisit } from "@/components/fresh-on-visit";
import { SearchPicker } from "@/components/search-picker";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useFieldIds } from "@/components/use-field-ids";
import { keepOnFailure } from "@/lib/keep-on-failure";
import { checkPrescriptionAction, savePrescriptionAction, searchDrugsAction, type SaveState } from "./actions";
import { useEncounterState } from "./encounter-state";
import { SafetyReport } from "./prescription-safety";
import { SaveBar, useUnsaved } from "./save-bar";

type Line = Omit<PrescriptionItemInput, "total"> & {
  total: string | null;
  name: string;
  detail: string;
  isActive: boolean;
};
type Errors = Record<string, string>;
type Ids = ReturnType<typeof useFieldIds<Errors>>;
type Props = { appointmentId: string; initial: Prescription["items"]; healthKey: string };
type Submission = { items: PrescriptionItemInput[]; formData: FormData };
type FieldsProps = Props & {
  save: (
    previous: SaveState<Errors>,
    items: PrescriptionItemInput[],
    formData: FormData,
    safety: PrescriptionSafety | null,
  ) => Promise<SaveState<Errors>>;
  footer: (context: {
    state: SaveState<Errors>;
    unsaved: boolean;
    safety: PrescriptionSafety | null;
    empty: boolean;
    ids: Ids;
  }) => React.ReactNode;
};

const MAX_DRUGS = 20;

const describeDrug = (form: string | null, route: string | null, ingredients: string[]) =>
  [form, route, ingredients.join(", ")].filter(Boolean).join(" · ");

function savedLine(item: Prescription["items"][number]): Line {
  const line = {
    drugId: item.drug_id,
    name: item.drug_name,
    detail: describeDrug(item.dosage_form, item.route, item.ingredients),
    isActive: item.is_active,
    dose: formatDecimal(item.dose_quantity),
    unit: item.dose_unit,
    timeSlots: item.time_slots,
    mealRelation: item.meal_relation,
    days: String(item.duration_days),
    notes: item.notes ?? "",
  };
  return { ...line, total: suggestedTotal(line) === item.total_quantity ? null : formatDecimal(item.total_quantity) };
}

const newLine = (drug: DrugMatch): Line => ({
  drugId: drug.id,
  name: `${drug.brand_name} ${drug.strength}`,
  detail: describeDrug(drug.dosage_form, drug.route, drug.ingredients),
  isActive: true,
  dose: "",
  unit: drug.unit,
  timeSlots: [],
  mealRelation: "ANY",
  days: "",
  total: null,
  notes: "",
});

function useSafetyCheck(appointmentId: string, drugIds: string[], healthKey: string) {
  const { revision } = useEncounterState();
  const [attempt, setAttempt] = useState(0);
  const [checked, setChecked] = useState<{ key: string; safety: PrescriptionSafety | null } | null>(null);
  const drugKey = drugIds.join(",");
  const key = [drugKey, healthKey, revision, attempt].join("|");

  useEffect(() => {
    if (!drugKey) return;
    let stale = false;
    const finish = (safety: PrescriptionSafety | null) => {
      if (!stale) setChecked({ key, safety });
    };
    checkPrescriptionAction(appointmentId, drugKey.split(",")).then(finish, () => finish(null));
    return () => {
      stale = true;
    };
  }, [appointmentId, drugKey, key]);

  const current = checked?.key === key ? checked : null;
  return { safety: current?.safety ?? null, checking: !current, retry: () => setAttempt((value) => value + 1) };
}

export function PrescriptionForm(props: Props) {
  return (
    <FreshOnVisit>
      <PrescriptionFields
        {...props}
        save={(previous, items) => savePrescriptionAction(previous, props.appointmentId, items)}
        footer={({ state, unsaved }) => <SaveBar label="Lưu đơn nháp" unsaved={unsaved} saved={state.saved} />}
      />
    </FreshOnVisit>
  );
}

export function PrescriptionFields({ appointmentId, initial, healthKey, save, footer }: FieldsProps) {
  const [lines, setLines] = useState(() => initial.map(savedLine));
  const checkable = lines.filter(({ isActive }) => isActive).map(({ drugId }) => drugId);
  const { safety, checking, retry } = useSafetyCheck(appointmentId, checkable, healthKey);
  const [state, dispatch, pending] = useActionState(
    keepOnFailure(async (previous: SaveState<Errors>, { items, formData }: Submission) => {
      const next = await save(previous, items, formData, safety);
      if (next.message) retry();
      return next;
    }),
    { message: "", errors: {}, values: {}, saved: false },
  );
  const { unsaved, markEdited } = useUnsaved(state);
  const ids = useFieldIds<Errors>(state.errors);
  const { fieldId } = ids;
  const [focusOn, setFocusOn] = useState<{ id: string } | null>(null);

  useEffect(() => {
    if (focusOn) document.getElementById(focusOn.id)?.focus();
  }, [focusOn]);

  function changeLines(next: Line[], focus: string) {
    setLines(next);
    setFocusOn({ id: fieldId(focus) });
    markEdited();
  }

  function edit(drugId: string, change: Partial<Line>) {
    setLines((current) => current.map((line) => (line.drugId === drugId ? { ...line, ...change } : line)));
    markEdited();
  }

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const items = lines.map(({ drugId, dose, unit, timeSlots, mealRelation, days, total, notes }) => ({
      drugId,
      dose,
      unit,
      timeSlots,
      mealRelation,
      days,
      total: total ?? "",
      notes,
    }));
    startTransition(() => dispatch({ items, formData }));
  }

  return (
    <form onSubmit={submit} noValidate>
      <FormFieldset state={state}>
        <fieldset disabled={pending} className="m-0 flex min-w-0 flex-col gap-4 border-0 p-0">
          <div role="alert" className="text-destructive empty:hidden">
            {state.message}
          </div>
          <Field>
            <Label htmlFor={fieldId("search")}>Thêm thuốc</Label>
            <SearchPicker
              id={fieldId("search")}
              placeholder="Gõ tên thuốc hoặc hoạt chất"
              emptyText="Không có thuốc nào khớp trong danh mục."
              search={searchDrugsAction}
              describe={(drug) => ({
                key: drug.id,
                label: `${drug.brand_name} ${drug.strength} – ${describeDrug(drug.dosage_form, drug.route, drug.ingredients)}`,
                blocked: lines.some(({ drugId }) => drugId === drug.id)
                  ? "Đã có trong đơn"
                  : lines.length >= MAX_DRUGS
                    ? `Đơn đã đủ ${MAX_DRUGS} thuốc`
                    : undefined,
              })}
              onPick={(drug) => changeLines([...lines, newLine(drug)], `dose:${drug.id}`)}
            />
          </Field>
          {lines.length === 0 ? (
            <p>Chưa có thuốc nào trong đơn. Ca không cần thuốc thì để trống.</p>
          ) : (
            lines.map((line) => (
              <DrugLine
                key={line.drugId}
                line={line}
                ids={ids}
                onEdit={(change) => edit(line.drugId, change)}
                onRemove={() =>
                  changeLines(
                    lines.filter(({ drugId }) => drugId !== line.drugId),
                    "search",
                  )
                }
              />
            ))
          )}
          {checkable.length > 0 && <SafetyReport safety={safety} checking={checking} onRetry={retry} />}
          {footer({ state, unsaved, safety, empty: lines.length === 0, ids })}
        </fieldset>
      </FormFieldset>
    </form>
  );
}

function DrugLine({
  line,
  ids: { fieldId, errorProps, errorText },
  onEdit,
  onRemove,
}: {
  line: Line;
  ids: Ids;
  onEdit: (change: Partial<Line>) => void;
  onRemove: () => void;
}) {
  const { drugId, name } = line;
  const suggested = suggestedTotal(line);
  const suggestedText = suggested === null ? "" : formatDecimal(suggested);
  const key = (part: string) => `${part}:${drugId}`;

  const input = (part: "dose" | "unit" | "days" | "notes", label: string, inputMode?: "decimal" | "numeric") => (
    <Field>
      <Label htmlFor={fieldId(key(part))}>{label}</Label>
      <Input
        id={fieldId(key(part))}
        inputMode={inputMode}
        autoComplete="off"
        value={line[part]}
        onChange={(event) => onEdit({ [part]: event.target.value })}
        {...errorProps(key(part))}
      />
      {errorText(key(part))}
    </Field>
  );

  return (
    <div role="group" aria-label={name} className="flex flex-col gap-4 rounded-lg border border-border p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="font-semibold [overflow-wrap:anywhere]">{name}</h3>
          <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">{line.detail}</p>
          {!line.isActive && (
            <p className="text-sm text-destructive">
              Thuốc này đã ngừng dùng và không được kiểm tra an toàn. Bỏ khỏi đơn rồi mới lưu được.
            </p>
          )}
        </div>
        <Button type="button" variant="outline" size="sm" aria-label={`Bỏ ${name}`} onClick={onRemove}>
          Bỏ
        </Button>
      </div>
      <div className="grid grid-cols-2 items-start gap-4 lg:grid-cols-4">
        {input("dose", "Liều mỗi lần", "decimal")}
        {input("unit", "Đơn vị")}
        <Field>
          <Label htmlFor={fieldId(key("timeSlots"))}>Số lần mỗi ngày</Label>
          <NativeSelect
            id={fieldId(key("timeSlots"))}
            className="w-full"
            value={line.timeSlots.length || ""}
            onChange={(event) => onEdit({ timeSlots: SUGGESTED_TIME_SLOTS[Number(event.target.value)] ?? [] })}
            {...errorProps(key("timeSlots"))}
          >
            <NativeSelectOption value="">Chọn</NativeSelectOption>
            {Object.keys(SUGGESTED_TIME_SLOTS).map((times) => (
              <NativeSelectOption key={times} value={times}>
                {times} lần
              </NativeSelectOption>
            ))}
          </NativeSelect>
          {errorText(key("timeSlots"))}
        </Field>
        {input("days", "Số ngày dùng", "numeric")}
      </div>
      {line.timeSlots.length > 0 && (
        <div className="flex flex-wrap gap-4">
          {line.timeSlots.map((slot, index) => (
            <Field key={index} className="w-40">
              <Label htmlFor={fieldId(key(`slot${index}`))}>Giờ dùng lần {index + 1}</Label>
              <Input
                id={fieldId(key(`slot${index}`))}
                type="time"
                value={slot}
                onChange={(event) =>
                  onEdit({ timeSlots: line.timeSlots.map((old, at) => (at === index ? event.target.value : old)) })
                }
              />
            </Field>
          ))}
        </div>
      )}
      <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field>
          <Label htmlFor={fieldId(key("mealRelation"))}>Bữa ăn</Label>
          <NativeSelect
            id={fieldId(key("mealRelation"))}
            className="w-full"
            value={line.mealRelation}
            onChange={(event) => onEdit({ mealRelation: event.target.value as Line["mealRelation"] })}
            {...errorProps(key("mealRelation"))}
          >
            {Object.entries(MEAL_RELATION_LABELS).map(([value, label]) => (
              <NativeSelectOption key={value} value={value}>
                {label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          {errorText(key("mealRelation"))}
        </Field>
        <Field>
          <Label htmlFor={fieldId(key("total"))}>Tổng số lượng</Label>
          <Input
            id={fieldId(key("total"))}
            inputMode="decimal"
            autoComplete="off"
            value={line.total ?? suggestedText}
            onChange={(event) => onEdit({ total: event.target.value })}
            onBlur={() => line.total === "" && onEdit({ total: null })}
            {...errorProps(key("total"))}
          />
          {errorText(key("total"))}
          {line.total !== null && line.total !== suggestedText && suggestedText && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span>Tính sẵn: {suggestedText}</span>
              <Button type="button" variant="ghost" size="sm" onClick={() => onEdit({ total: null })}>
                Dùng số tính sẵn
              </Button>
            </div>
          )}
        </Field>
        <div className="sm:col-span-2">{input("notes", "Ghi chú (không bắt buộc)")}</div>
      </div>
    </div>
  );
}
