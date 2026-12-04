"use client";

import { usePathname } from "next/navigation";
import { whatsappUrl } from "@/config/site";
import { WhatsAppIcon } from "@/components/icons";

// En el wizard taparía los botones de acción; en el admin y el login no aporta
const HIDDEN_PREFIXES = ["/reservar", "/admin", "/sign-in", "/sign-up"];

// Botón flotante para consultar por WhatsApp desde cualquier pantalla pública
export function WhatsAppFab() {
  const pathname = usePathname();
  if (HIDDEN_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return null;

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribinos por WhatsApp"
      className="motion-press fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 inline-flex h-14 animate-pop-in items-center gap-2 rounded-full bg-whatsapp px-4 font-bold text-white shadow-lifted transition-[background-color,scale] duration-150 ease-out-strong [animation-delay:600ms] hover:bg-[#1a8a4b] active:scale-[0.96] sm:right-6 sm:bottom-6 sm:px-5"
    >
      <WhatsAppIcon className="size-7" />
      <span className="hidden sm:inline">¿Dudas? Escribime</span>
    </a>
  );
}
