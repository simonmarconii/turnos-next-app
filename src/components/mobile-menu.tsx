"use client";

import { useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { siteConfig } from "@/config/site";

// Menú lateral para el celular (debajo de `md`). Usa <dialog> nativo con showModal(): trae la
// trampa de foco, Escape y el fondo oscuro sin librerías. La animación está en globals.css
// (.drawer). Los items llegan como `children` para que puedan ser Server Components
// (<Show> de Clerk, el link de admin que lee el rol en el servidor).
export function MobileMenu({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Al cambiar de página se cierra (por si la navegación no vino de un click adentro).
  // Se ajusta durante el render en vez de en un efecto, como recomienda React.
  const [lastPathname, setLastPathname] = useState(pathname);
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setOpen(false);
  }

  // Si la ventana se agranda hasta mostrar el navbar normal, el menú no tiene sentido
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 48rem)");
    const onChange = () => desktop.matches && setOpen(false);
    desktop.addEventListener("change", onChange);
    return () => desktop.removeEventListener("change", onChange);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Abrir menú"
        aria-expanded={open}
        aria-haspopup="dialog"
        className="motion-press grid size-12 place-items-center rounded-full text-foreground transition-[background-color,scale] duration-150 ease-out-strong hover:bg-soft active:scale-[0.94]"
      >
        <Menu className="size-7" aria-hidden="true" />
      </button>

      <dialog
        ref={ref}
        aria-labelledby={titleId}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          // Fondo (fuera del panel) o cualquier link/botón de adentro: se cierra
          const target = event.target as HTMLElement;
          if (target === ref.current || target.closest("a, button")) setOpen(false);
        }}
        className="drawer fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-[85%] max-w-[22rem] bg-background p-0 text-foreground shadow-lifted"
      >
        <div className="flex h-full flex-col gap-6 overflow-y-auto px-5 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between gap-3">
            <p id={titleId} className="font-display text-xl leading-tight font-bold">
              {siteConfig.name}
            </p>
            <button
              type="button"
              aria-label="Cerrar menú"
              className="motion-press -mr-2 grid size-12 shrink-0 place-items-center rounded-full text-muted transition-[background-color,color,scale] duration-150 ease-out-strong hover:bg-soft hover:text-foreground active:scale-[0.94]"
            >
              <X className="size-7" aria-hidden="true" />
            </button>
          </div>
          {children}
        </div>
      </dialog>
    </>
  );
}
