import "server-only";

import { connection } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { lockSchedule } from "@/lib/availability";

// Vencimiento persistido de las reservas de Mercado Pago (D026 en docs/DECISIONES.md). Un turno
// PENDING_PAYMENT cuya reserva venció pasa a EXPIRED y su cobro de Mercado Pago pendiente a
// CANCELLED. Se barre de forma lazy (al reservar y al cargar el admin, Mis turnos y el retorno del
// pago) y con un cron diario de respaldo. Misma condición que `isHoldExpired` (src/lib/appointments.ts).

// Asume que quien llama ya tomó `lockSchedule(tx)`: así no compite con la confirmación de un pago
// tardío (`syncMercadoPagoPayment`), que también toma el lock. Devuelve cuántos turnos venció.
export async function expireStaleReservations(tx: Prisma.TransactionClient, now = new Date()) {
  const stale = await tx.appointment.findMany({
    where: {
      status: "PENDING_PAYMENT",
      OR: [{ reservedUntil: null }, { reservedUntil: { lte: now } }],
    },
    select: { id: true },
  });
  if (stale.length === 0) return 0;

  const ids = stale.map((appointment) => appointment.id);
  const { count } = await tx.appointment.updateMany({
    where: { id: { in: ids }, status: "PENDING_PAYMENT" },
    data: { status: "EXPIRED", reservedUntil: null },
  });
  // Solo los cobros que no empezaron: un pago IN_PROCESS todavía se puede acreditar y un pago
  // aprobado tardío se resuelve igual (D015); REJECTED ya es un estado final del intento.
  await tx.payment.updateMany({
    where: { appointmentId: { in: ids }, method: "MERCADO_PAGO", status: "PENDING" },
    data: { status: "CANCELLED" },
  });
  return count;
}

// Barrido en su propia transacción con el lock. Si falla no corta nada: las pantallas siguen
// mostrando bien el estado con `effectiveStatus` y la disponibilidad ignora las reservas vencidas.
export async function expireStaleReservationsNow(): Promise<number | null> {
  // Solo en request time: la transacción interactiva de Prisma genera ids con crypto.randomUUID(),
  // que Cache Components no permite durante el prerender. Va fuera del try para no atrapar la
  // señal con la que Next corta el prerender.
  await connection();
  try {
    return await prisma.$transaction(async (tx) => {
      await lockSchedule(tx);
      return expireStaleReservations(tx);
    });
  } catch (error) {
    console.error("No se pudieron vencer las reservas de Mercado Pago", error);
    return null;
  }
}
