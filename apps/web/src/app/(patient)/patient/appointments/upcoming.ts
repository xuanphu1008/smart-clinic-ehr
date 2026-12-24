import type { Appointment } from "@smart-clinic/shared";

const UPCOMING_STATUSES = new Set(["CONFIRMED", "CHECKED_IN", "IN_CONSULTATION", "TESTING"]);

export const isUpcoming = (appointment: Appointment, today: string) =>
  UPCOMING_STATUSES.has(appointment.status) && appointment.appointmentDate >= today;

export function splitAppointments(newestFirst: Appointment[], today: string) {
  return {
    upcoming: newestFirst.filter((appointment) => isUpcoming(appointment, today)).reverse(),
    past: newestFirst.filter((appointment) => !isUpcoming(appointment, today)),
  };
}
