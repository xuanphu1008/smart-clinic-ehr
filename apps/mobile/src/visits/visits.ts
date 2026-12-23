import type { Appointment } from '@smart-clinic/shared';

const UPCOMING: Appointment['status'][] = ['CONFIRMED', 'CHECKED_IN', 'IN_CONSULTATION', 'TESTING'];

const startOf = (visit: Appointment) => `${visit.appointmentDate}T${visit.slotStartTime}`;

export function nextVisit(visits: Appointment[], today: string): Appointment | undefined {
  return visits
    .filter((visit) => UPCOMING.includes(visit.status) && visit.appointmentDate >= today)
    .sort((a, b) => startOf(a).localeCompare(startOf(b)))[0];
}
