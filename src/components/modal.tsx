"use client";

import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

// Modal sobre <dialog> nativo: maneja el foco, Escape y el fondo oscuro sin librerías.
// La animación de entrada/salida está en globals.css (.modal). En el celular se apoya abajo,
// como una hoja, para alcanzar los botones con el pulgar.
export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      // Un click en el fondo (fuera del contenido) cierra el modal
      onClick={(event) => event.target === ref.current && onClose()}
      aria-labelledby={titleId}
      className="modal mx-auto mt-auto mb-0 w-full max-w-lg rounded-t-[2rem] bg-surface text-foreground shadow-lifted sm:m-auto sm:w-[calc(100%-2rem)] sm:rounded-[2rem]"
    >
      <div className="flex max-h-[90svh] flex-col gap-5 overflow-y-auto p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:max-h-[85svh] sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="pt-1.5 font-display text-2xl font-semibold">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="motion-press -mt-1 -mr-2 grid size-12 shrink-0 place-items-center rounded-full text-muted transition-[background-color,color,scale] duration-150 ease-out-strong hover:bg-soft hover:text-foreground active:scale-[0.94]"
            aria-label="Cerrar"
          >
            <X className="size-6" />
          </button>
        </div>
        {open && children}
      </div>
    </dialog>
  );
}
