import { card } from "@/components/ui";

// Tarjeta de resumen de un turno: pares etiqueta/valor (servicio, precio, día, hora…)
export function BookingSummary({
  rows,
  className = "",
}: {
  rows: [label: string, value: string][];
  className?: string;
}) {
  return (
    <dl className={`${card} flex flex-col gap-4 text-left text-lg ${className}`}>
      {rows.map(([label, value]) => (
        <div
          key={label}
          className="flex flex-wrap justify-between gap-x-4 gap-y-1 border-b border-line/80 pb-4 last:border-0 last:pb-0"
        >
          <dt className="text-muted">{label}</dt>
          <dd className="text-right font-bold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
