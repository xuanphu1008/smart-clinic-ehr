"use client";

import { useEffect, useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "cn";

type Choice = { key: string; label: string; blocked?: string };

type Props<T> = {
  id: string;
  search: (query: string) => Promise<T[]>;
  describe: (item: T) => Choice;
  onPick: (item: T) => void;
  emptyText: string;
  placeholder?: string;
};

type Found<T> = { query: string; items: T[]; failed: boolean };

const SEARCH_DELAY_MS = 250;

export function SearchPicker<T>({ id, search, describe, onPick, emptyText, placeholder }: Props<T>) {
  const listId = useId();
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<Found<T> | null>(null);
  const [active, setActive] = useState(-1);
  const [open, setOpen] = useState(false);

  const wanted = query.trim();
  const current = found?.query === wanted ? found : null;
  const choices = current?.items.map((item) => ({ item, ...describe(item) })) ?? [];
  const expanded = open && wanted !== "" && choices.length > 0;
  const optionId = (index: number) => `${listId}-${index}`;

  useEffect(() => {
    if (!wanted) return;
    let stale = false;
    const finish = (items: T[], failed: boolean) => {
      if (stale) return;
      setFound({ query: wanted, items, failed });
      setActive(-1);
    };
    const timer = setTimeout(() => {
      search(wanted).then(
        (items) => finish(items, false),
        () => finish([], true),
      );
    }, SEARCH_DELAY_MS);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [wanted, search]);

  useEffect(() => {
    if (active >= 0) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, listId]);

  function pick(index: number) {
    const choice = choices[index];
    if (!choice || choice.blocked) return;
    onPick(choice.item);
    setQuery("");
    setFound(null);
    setActive(-1);
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter") {
      event.preventDefault();
      if (expanded) pick(active);
    } else if (event.key === "Escape" && expanded) {
      event.preventDefault();
      setOpen(false);
      setActive(-1);
    } else if ((event.key === "ArrowDown" || event.key === "ArrowUp") && choices.length > 0) {
      event.preventDefault();
      setOpen(true);
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((index) => (index < 0 && step < 0 ? choices.length - 1 : (index + step + choices.length) % choices.length));
    }
  }

  let status = "";
  if (wanted !== "" && !open) status = "Chưa chọn mục nào trong danh sách.";
  else if (wanted !== "" && !current) status = "Đang tìm…";
  else if (current?.failed) status = "Chưa tìm được lúc này. Vui lòng thử lại.";
  else if (current && choices.length === 0) status = emptyText;

  return (
    <div className="flex flex-col gap-1">
      <div className="relative">
        <Input
          id={id}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={expanded ? listId : undefined}
          aria-activedescendant={expanded && active >= 0 ? optionId(active) : undefined}
          autoComplete="off"
          spellCheck={false}
          maxLength={100}
          placeholder={placeholder}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
        />
        {expanded && (
          <ul
            id={listId}
            role="listbox"
            aria-label="Kết quả tìm"
            className="absolute inset-x-0 top-full z-10 mt-1 max-h-72 overflow-y-auto rounded-lg border border-input bg-popover p-1 text-popover-foreground shadow-lg"
          >
            {choices.map(({ key, label, blocked }, index) => (
              <li
                key={key}
                id={optionId(index)}
                role="option"
                aria-selected={index === active}
                aria-disabled={blocked ? true : undefined}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => pick(index)}
                className={cn(
                  "flex min-h-10 flex-col justify-center rounded-lg px-3 py-2 [overflow-wrap:anywhere]",
                  index === active && "bg-secondary text-secondary-foreground",
                  blocked ? "cursor-not-allowed text-muted-foreground" : "cursor-pointer hover:bg-muted",
                )}
              >
                <span>{label}</span>
                {blocked && <span className="text-sm">{blocked}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {status}
      </p>
    </div>
  );
}
