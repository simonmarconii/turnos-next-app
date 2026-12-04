"use client";

import { useState } from "react";
import { CalendarClock, CreditCard, X } from "lucide-react";
import type { AppointmentStatus } from "@/generated/prisma/client";
import { whatsappUrl } from "@/config/site";
import { ConfirmDialog, RescheduleDialog } from "@/components/appointment-dialogs";
import { Modal } from "@/components/modal";
import { StatusBadge } from "@/components/status-badge";
import { WhatsAppIcon } from "@/components/icons";
import {
  buttonDanger,
  buttonPrimary,
  buttonSecondary,
  buttonSmall,
  card,
} from "@/components/ui";
import {
  cancelAppointmentAction,
  getRescheduleAvailabilityAction,
  rescheduleAppointmentAction,
} from "./actions";

// Datos ya formateados en el servidor (las fechas y el precio no cruzan como Date/Decimal)
export type AppointmentView = {
  id: string;
  serviceName: string;
  dateLabel: string;
  timeLabel: string;
  dayNumber: string;
  monthShort: string;
  status: AppointmentStatus;
  paymentLabel: string;
  priceLabel: string | null;
  paidOnline: boolean;
  canCancel: boolean;
  canReschedule: boolean;
  // Faltan más de 24 hs: el cliente todavía puede reprogramar o cancelar
  withinLimit: boolean;
  payUrl: string | null;
};

function WhatsAppLink({ children }: { children: React.ReactNode }) {
  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 font-bold text-primary underline underline-offset-4"
    >
      {children}
    </a>
  );
}

export function AppointmentCard({ appointment }: { appointment: AppointmentView }) {
  const [dialog, setDialog] = useState<"cancel" | "reschedule" | null>(null);
  const close = () => setDialog(null);
  const when = `${appointment.dateLabel.toLowerCase()} a las ${appointment.timeLabel} hs`;
  const hasActions = appointment.payUrl || appointment.canReschedule || appointment.canCancel;

  return (
    <article className={`${card} flex flex-col gap-5`}>
      <div className="flex items-start gap-4">
        {/* Fecha tipo hoja de calendario: se lee de un vistazo */}
        <div
          aria-hidden="true"
          className="flex w-16 shrink-0 flex-col items-center overflow-hidden rounded-2xl border border-line/80 bg-background text-center"
        >
          <span className="w-full bg-primary py-0.5 text-xs font-bold tracking-wide text-white uppercase">
            {appointment.monthShort}
          </span>
          <span className="py-1 font-display text-3xl leading-tight font-bold">
            {appointment.dayNumber}
          </span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xl font-bold">{appointment.serviceName}</h3>
            <StatusBadge status={appointment.status} />
          </div>
          <p className="text-lg font-bold text-primary">
            {appointment.dateLabel} · {appointment.timeLabel} hs
          </p>
          <p className="text-muted">
            {appointment.paymentLabel}
            {appointment.priceLabel && ` · ${appointment.priceLabel}`}
          </p>
        </div>
      </div>

      {hasActions &&
        (appointment.withinLimit ? (
          <div className="flex flex-col gap-2 border-t border-line/80 pt-5 sm:flex-row sm:flex-wrap">
            {appointment.payUrl && (
              <a href={appointment.payUrl} className={`${buttonPrimary} ${buttonSmall}`}>
                <CreditCard className="size-5" aria-hidden="true" />
                Completar pago
              </a>
            )}
            {appointment.canReschedule && (
              <button
                type="button"
                onClick={() => setDialog("reschedule")}
                className={`${buttonSecondary} ${buttonSmall}`}
              >
                <CalendarClock className="size-5" aria-hidden="true" />
                Cambiar día u hora
              </button>
            )}
            {appointment.canCancel && (
              <button
                type="button"
                onClick={() => setDialog("cancel")}
                className={`${buttonDanger} ${buttonSmall}`}
              >
                <X className="size-5" aria-hidden="true" />
                Cancelar turno
              </button>
            )}
          </div>
        ) : (
          <p className="rounded-2xl bg-soft p-4">
            Faltan menos de 24 hs para tu turno, así que ya no se puede cambiar ni cancelar
            desde la web. Si necesitás hacerlo,{" "}
            <WhatsAppLink>
              <WhatsAppIcon className="size-4" />
              escribime por WhatsApp
            </WhatsAppLink>
            .
          </p>
        ))}

      <Modal open={dialog === "cancel"} onClose={close} title="Cancelar turno">
        <ConfirmDialog
          danger
          confirmLabel="Sí, cancelar"
          pendingLabel="Cancelando…"
          action={() => cancelAppointmentAction(appointment.id)}
          onDone={close}
        >
          <p className="text-lg">
            ¿Querés cancelar tu turno de <strong>{appointment.serviceName}</strong> del{" "}
            <strong>{when}</strong>?
          </p>
          {appointment.paidOnline && (
            <p className="rounded-2xl bg-amber-50 p-4 text-amber-900">
              La cancelación no genera un reembolso automático. Para coordinarlo,{" "}
              <WhatsAppLink>escribinos por WhatsApp</WhatsAppLink>.
            </p>
          )}
        </ConfirmDialog>
      </Modal>
      <Modal open={dialog === "reschedule"} onClose={close} title="Cambiar día u hora">
        <RescheduleDialog
          appointmentId={appointment.id}
          description={`${appointment.serviceName} · hoy está para el ${when}.`}
          loadAvailability={getRescheduleAvailabilityAction}
          reschedule={rescheduleAppointmentAction}
          onDone={close}
        />
      </Modal>
    </article>
  );
}
