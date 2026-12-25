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

export function ageLabel(dateOfBirth: string, today: string): string {
  const birthdayAhead = today.slice(5) < dateOfBirth.slice(5) ? 1 : 0;
  const years = Number(today.slice(0, 4)) - Number(dateOfBirth.slice(0, 4)) - birthdayAhead;
  return years < 1 ? "Dưới 1 tuổi" : `${years} tuổi`;
}
