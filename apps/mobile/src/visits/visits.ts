import type { Appointment } from '@smart-clinic/shared';

const UPCOMING: Appointment['status'][] = ['CONFIRMED', 'CHECKED_IN', 'IN_CONSULTATION', 'TESTING'];

const startOf = (visit: Appointment) => `${visit.appointmentDate}T${visit.slotStartTime}`;
const byStart = (a: Appointment, b: Appointment) => startOf(a).localeCompare(startOf(b));

export const isUpcoming = (visit: Appointment, today: string) => UPCOMING.includes(visit.status) && visit.appointmentDate >= today;

export function splitVisits(visits: Appointment[], today: string) {
  const ordered = [...visits].sort(byStart);
  return {
    upcoming: ordered.filter((visit) => isUpcoming(visit, today)),
    past: ordered.filter((visit) => !isUpcoming(visit, today)).reverse(),
  };
}

export function groupByDay(visits: Appointment[]) {
  const days: { date: string; visits: Appointment[] }[] = [];
  for (const visit of [...visits].sort(byStart)) {
    const last = days[days.length - 1];
    if (last?.date === visit.appointmentDate) last.visits.push(visit);
    else days.push({ date: visit.appointmentDate, visits: [visit] });
  }
  return days;
}

export const nextVisit = (visits: Appointment[], today: string): Appointment | undefined => splitVisits(visits, today).upcoming[0];
