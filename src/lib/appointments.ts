import type {
  AppointmentStatus,
  PaymentMethod,
  PaymentStatus,
} from "@/generated/prisma/client";
import { bookingConfig } from "@/config/booking";

// Reglas sobre lo que el cliente puede hacer con sus turnos (D004 en docs/DECISIONES.md).
// Se usan para mostrar los botones y, otra vez, en las Server Actions.

// Resultado de las Server Actions que modifican turnos, servicios o bloqueos
export type ActionResult = { ok: true } | { ok: false; message: string };

// Reprogramar no aplica a PENDING_PAYMENT: primero tiene que completar el pago
const CANCELLABLE: AppointmentStatus[] = ["PENDING_PAYMENT", "PENDING", "CONFIRMED", "RESCHEDULED"];
const RESCHEDULABLE: AppointmentStatus[] = ["PENDING", "CONFIRMED", "RESCHEDULED"];

// Turnos que todavía van a ocurrir (o esperan pago dentro de su reserva)
const ACTIVE: AppointmentStatus[] = ["PENDING_PAYMENT", "PENDING", "CONFIRMED", "RESCHEDULED"];

export function isActiveStatus(status: AppointmentStatus) {
  return ACTIVE.includes(status);
}

// Admin: se puede marcar como realizado un turno tomado, se pague en el local o con Mercado Pago
// (no uno que todavía espera el pago online)
export function canComplete(status: AppointmentStatus) {
  return RESCHEDULABLE.includes(status);
}

// Admin: solo los turnos que se pagan en el local tienen un cobro para registrar. Se puede
// mientras el turno no esté cancelado ni vencido (también después de marcarlo como realizado).
export function canRegisterPayment(appointment: {
  status: AppointmentStatus;
  payments: { method: PaymentMethod; status: PaymentStatus }[];
}) {
  return (
    [...RESCHEDULABLE, "COMPLETED"].includes(appointment.status) &&
    appointment.payments.some(
      (payment) => payment.method === "IN_STORE" && payment.status === "PENDING",
    )
  );
}

export function canCancel(status: AppointmentStatus) {
  return CANCELLABLE.includes(status);
}

export function canReschedule(status: AppointmentStatus) {
  return RESCHEDULABLE.includes(status);
}

// Motivo opcional al reprogramar (D027): solo viaja en el email del cambio, no se guarda.
export const RESCHEDULE_REASON_MAX_LENGTH = 300;

// Normaliza el motivo (recorta y colapsa espacios y saltos de línea). Sin texto → null.
export function parseRescheduleReason(
  value: unknown,
): { ok: true; reason: string | null } | { ok: false; message: string } {
  if (typeof value !== "string") return { ok: true, reason: null };
  const reason = value.replace(/\s+/g, " ").trim();
  if (!reason) return { ok: true, reason: null };
  if (reason.length > RESCHEDULE_REASON_MAX_LENGTH) {
    return {
      ok: false,
      message: `El motivo puede tener hasta ${RESCHEDULE_REASON_MAX_LENGTH} caracteres.`,
    };
  }
  return { ok: true, reason };
}

// El cliente puede reprogramar o cancelar hasta 24 hs antes del turno
export function isWithinChangeLimit(date: Date, now = new Date()) {
  return date.getTime() - now.getTime() >= bookingConfig.clientChangeLimitHours * 3_600_000;
}

// Resumen del cobro para mostrar. `payments` ordenados del más nuevo al más viejo: el cobro
// relevante es el aprobado, si hay; si no, el último intento.
export function paymentLabel(payments: { method: PaymentMethod; status: PaymentStatus }[]) {
  const payment = payments.find((p) => p.status === "PAID") ?? payments[0];
  if (!payment) return "Sin pago registrado";
  if (payment.method === "IN_STORE") {
    return payment.status === "PAID" ? "Pagado en el local" : "Pago en el local";
  }
  return payment.status === "PAID" ? "Pagado con Mercado Pago" : "Mercado Pago (pendiente)";
}

type HoldInfo = { status: AppointmentStatus; reservedUntil: Date | null };

// Turno esperando pago cuya reserva (D011) ya venció o no tiene vencimiento. Misma condición que
// barre `expireStaleReservations` (src/lib/reservation-expiry.ts) para persistirlo (D026).
export function isHoldExpired(appointment: HoldInfo, now = new Date()) {
  return (
    appointment.status === "PENDING_PAYMENT" &&
    (!appointment.reservedUntil || appointment.reservedUntil <= now)
  );
}

// Un turno con la reserva vencida ya está vencido aunque el barrido todavía no haya actualizado el
// registro (D026): red de seguridad entre barridos
export function effectiveStatus(appointment: HoldInfo, now = new Date()): AppointmentStatus {
  return isHoldExpired(appointment, now) ? "EXPIRED" : appointment.status;
}
