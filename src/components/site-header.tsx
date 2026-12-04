"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

// Header fijo arriba: translúcido con desenfoque, y con borde + sombra suave apenas se
// scrollea, para separarlo del contenido que pasa por debajo.
export function SiteHeader({ children }: { children: React.ReactNode }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 8);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header
      data-scrolled={scrolled}
      className="sticky top-0 z-50 border-b border-transparent bg-background/80 backdrop-blur-md transition-[border-color,box-shadow,background-color] duration-200 data-[scrolled=true]:border-line/70 data-[scrolled=true]:bg-background/90 data-[scrolled=true]:shadow-soft"
    >
      {children}
    </header>
  );
}

export type NavVariant = "bar" | "drawer";

const NAV_VARIANTS: Record<NavVariant, string> = {
  // Navbar de desktop: píldora compacta
  bar: "h-11 rounded-full px-4",
  // Menú lateral del celular: fila ancha y alta, fácil de tocar
  drawer: "h-14 w-full rounded-2xl px-4 text-lg",
};

// Link de navegación que se marca cuando es la página actual
export function NavLink({
  href,
  children,
  variant = "bar",
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  variant?: NavVariant;
  className?: string;
}) {
  const pathname = usePathname();
  // La home solo está activa en "/" (si no, cualquier ruta la marcaría)
  const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`inline-flex items-center gap-3 font-bold transition-colors duration-150 ${NAV_VARIANTS[variant]} ${
        active ? "bg-soft text-primary" : "text-foreground hover:bg-soft hover:text-primary"
      } ${className}`}
    >
      {children}
    </Link>
  );
}
