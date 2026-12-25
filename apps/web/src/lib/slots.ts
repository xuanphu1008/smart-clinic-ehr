import type { DaySlots } from "@smart-clinic/shared";

const PARTS = [
  { title: "Buổi sáng", from: "00:00", to: "12:00" },
  { title: "Buổi chiều", from: "12:00", to: "18:00" },
  { title: "Buổi tối", from: "18:00", to: "24:00" },
];

export function dayParts(slots: DaySlots["slots"]) {
  return PARTS.map(({ title, from, to }) => ({
    title,
    slots: slots.filter(({ start }) => start >= from && start < to),
  })).filter((part) => part.slots.length > 0);
}

export const hasOpenSlot = (day: DaySlots) => day.slots.some(({ remaining }) => remaining > 0);

export function shortWeekday(date: string): string {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return day === 0 ? "CN" : `T${day + 1}`;
}
