import type { Appointment } from '@smart-clinic/shared';

const UPCOMING: Appointment['status'][] = ['CONFIRMED', 'CHECKED_IN', 'IN_CONSULTATION', 'TESTING'];

const startOf = (visit: Appointment) => `${visit.appointmentDate}T${visit.slotStartTime}`;

export const isUpcoming = (visit: Appointment, today: string) => UPCOMING.includes(visit.status) && visit.appointmentDate >= today;

export function splitVisits(visits: Appointment[], today: string) {
  const ordered = [...visits].sort((a, b) => startOf(a).localeCompare(startOf(b)));
  return {
    upcoming: ordered.filter((visit) => isUpcoming(visit, today)),
    past: ordered.filter((visit) => !isUpcoming(visit, today)).reverse(),
  };
}

export const nextVisit = (visits: Appointment[], today: string): Appointment | undefined => splitVisits(visits, today).upcoming[0];
