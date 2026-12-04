import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { CalendarPlus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { expireStaleReservationsNow } from "@/lib/reservation-expiry";
import {
  canCancel,
  canReschedule,
  effectiveStatus,
  isActiveStatus,
  isWithinChangeLimit,
  paymentLabel,
} from "@/lib/appointments";
import { formatDateBadge, formatLongDate, formatTime } from "@/lib/dates";
import { formatPrice } from "@/lib/format";
import { StatusBadge } from "@/components/status-badge";
import { buttonPrimary, card } from "@/components/ui";
import { Skeleton, SkeletonList } from "@/components/skeleton";
import { AppointmentCard, type AppointmentView } from "./appointment-card";

export const metadata: Metadata = { title: "Mis turnos" };

async function MyAppointments() {
  // El proxy ya exige sesión; puede no haber `User` si Clerk todavía no verificó el email
  const user = await getCurrentUser();
  if (!user) {
    return (
      <p className={`${card} text-center text-muted`}>
        No pudimos encontrar tu cuenta. Si reservaste como invitado, iniciá sesión con el mismo
        email que usaste para reservar.
      </p>
    );
  }

  await expireStaleReservationsNow(); // D026
  const appointments = await prisma.appointment.findMany({
    where: { userId: user.id },
    include: {
      service: { select: { name: true } },
      payments: { orderBy: { createdAt: "desc" } },
    },
    orderBy: { date: "asc" },
  });

  const now = new Date();
  const views = appointments.map((appointment): AppointmentView & { upcoming: boolean } => {
    const status = effectiveStatus(appointment, now);
    const badge = formatDateBadge(appointment.date);
    const payment = appointment.payments.find((p) => p.status === "PAID") ?? appointment.payments[0];
    const checkout = appointment.payments.find(
      (p) => p.method === "MERCADO_PAGO" && p.status === "PENDING" && p.mpInitPoint,
    );
    return {
      id: appointment.id,
      serviceName: appointment.service.name,
      dateLabel: formatLongDate(appointment.date),
      timeLabel: formatTime(appointment.date),
      dayNumber: badge.day,
      monthShort: badge.month,
      status,
      paymentLabel: paymentLabel(appointment.payments),
      priceLabel: payment ? formatPrice(payment.amount.toNumber()) : null,
      paidOnline: appointment.payments.some(
        (p) => p.method === "MERCADO_PAGO" && p.status === "PAID",
      ),
      canCancel: canCancel(status),
      canReschedule: canReschedule(status),
      withinLimit: isWithinChangeLimit(appointment.date, now),
      payUrl: status === "PENDING_PAYMENT" ? (checkout?.mpInitPoint ?? null) : null,
      upcoming: isActiveStatus(status) && appointment.date > now,
    };
  });

  const upcoming = views.filter((view) => view.upcoming);
  const history = views.filter((view) => !view.upcoming).reverse();

  return (
    <>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-4xl font-semibold sm:text-5xl">
            {user.firstName ? `Hola, ${user.firstName}` : ``}
          </h1>
          <p className="text-lg text-muted">Acá podés ver y gestionar tus turnos.</p>
        </div>
        <Link href="/reservar" className={`${buttonPrimary} shrink-0`}>
          <CalendarPlus className="size-5" aria-hidden="true" />
          Reservar nuevo turno
        </Link>
      </div>

      <section className="flex flex-col gap-4">
        <h2 className="font-display text-2xl font-semibold">Próximos turnos</h2>
        {upcoming.length > 0 ? (
          <ul className="flex flex-col gap-4">
            {upcoming.map((view) => (
              <li key={view.id}>
                <AppointmentCard appointment={view} />
              </li>
            ))}
          </ul>
        ) : (
          <div
            className={`${card} flex flex-col items-center gap-3 border-2! border-dashed py-10 text-center shadow-none!`}
          >
            <span className="grid size-16 place-items-center rounded-full bg-soft">
              <CalendarPlus className="size-8 text-primary" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <p className="text-lg font-bold">
              {history.length > 0 ? "No tenés turnos próximos." : "Todavía no tenés turnos."}
            </p>
            <p className="text-muted">Cuando reserves uno, lo vas a ver acá.</p>
          </div>
        )}
      </section>

      {history.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="font-display text-2xl font-semibold">Historial</h2>
          <ul className={`${card} flex flex-col p-0!`}>
            {history.map((view) => (
              <li
                key={view.id}
                className="flex flex-wrap items-center justify-between gap-3 border-b border-line/80 px-5 py-4 last:border-0 sm:px-6"
              >
                <div className="flex flex-col">
                  <span className="text-lg font-bold">{view.serviceName}</span>
                  <span className="text-muted">
                    {view.dateLabel} · {view.timeLabel} hs
                  </span>
                </div>
                <StatusBadge status={view.status} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function DashboardSkeleton() {
  return (
    <>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-12 w-56" />
        <Skeleton className="h-6 w-72" />
      </div>
      <SkeletonList label="Cargando tus turnos…" count={2} itemClassName="h-44" />
    </>
  );
}

export default function DashboardPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-10 px-5 py-10 sm:px-6 sm:py-14">
      <Suspense fallback={<DashboardSkeleton />}>
        <MyAppointments />
      </Suspense>
    </main>
  );
}
