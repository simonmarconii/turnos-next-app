// Bloques grises con pulso suave mientras carga el contenido: la página no "salta" al llegar
// los datos y se siente más rápida que un texto de "Cargando…".
export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-2xl bg-line/60 ${className}`} />;
}

// Lista de tarjetas genérica, con texto para lectores de pantalla
export function SkeletonList({ label, count = 3, itemClassName = "h-24" }: {
  label: string;
  count?: number;
  itemClassName?: string;
}) {
  return (
    <div role="status" className="flex flex-col gap-3">
      <span className="sr-only">{label}</span>
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className={`rounded-3xl ${itemClassName}`} />
      ))}
    </div>
  );
}
