import { DAY_OF_WEEK_LABELS } from "@smart-clinic/shared";

export function formatDate(date: string): string {
  return date.split("-").reverse().join("/");
}

export function weekdayOf(date: string): string {
  return DAY_OF_WEEK_LABELS[new Date(`${date}T00:00:00Z`).getUTCDay()];
}

export function formatTime(time: string): string {
  return time.slice(0, 5);
}
