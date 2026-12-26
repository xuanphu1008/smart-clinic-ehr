import type { Dose } from '@smart-clinic/shared';

export type DoseGroup = { time: string; doses: Dose[] };

export function groupByTime(doses: Dose[]): DoseGroup[] {
  const groups = new Map<string, Dose[]>();
  for (const dose of doses) groups.set(dose.time, [...(groups.get(dose.time) ?? []), dose]);
  return [...groups].map(([time, list]) => ({ time, doses: list }));
}

export const shiftDate = (date: string, days: number) => new Date(Date.parse(date) + days * 86_400_000).toISOString().slice(0, 10);
