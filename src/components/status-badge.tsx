import type { AppointmentStatus } from "@/generated/prisma/client";

// Etiquetas de estado (D021 en docs/DECISIONES.md). Se usan en "Mis turnos" y en el panel admin.
const STATUS_STYLES: Record<AppointmentStatus, { label: string; className: string; dot: string }> = {
  PENDING_PAYMENT: { label: "Esperando pago", className: "bg-amber-100 text-amber-900", dot: "bg-amber-500" },
  PENDING: { label: "Reservado", className: "bg-soft text-primary", dot: "bg-primary" },
  CONFIRMED: { label: "Confirmado", className: "bg-emerald-100 text-emerald-900", dot: "bg-emerald-600" },
  RESCHEDULED: { label: "Reprogramado", className: "bg-sky-100 text-sky-900", dot: "bg-sky-600" },
  COMPLETED: { label: "Realizado", className: "bg-stone-200 text-stone-700", dot: "bg-stone-500" },
  CANCELLED: { label: "Cancelado", className: "bg-danger/10 text-danger", dot: "bg-danger" },
  EXPIRED: { label: "Vencido", className: "bg-stone-100 text-stone-600", dot: "bg-stone-400" },
};

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  const { label, className, dot } = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-bold whitespace-nowrap ${className}`}
    >
      <span className={`size-2 rounded-full ${dot}`} aria-hidden="true" />
      {label}
    </span>
  );
}
