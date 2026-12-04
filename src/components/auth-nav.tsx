import Link from "next/link";
import { CalendarCheck, CalendarPlus, House, LayoutDashboard, LogIn } from "lucide-react";
import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import { getCurrentUser } from "@/lib/auth";
import { MobileMenu } from "@/components/mobile-menu";
import { NavLink, type NavVariant } from "@/components/site-header";
import { buttonPrimary, buttonSecondary } from "@/components/ui";

const pillBase =
  "motion-press inline-flex h-11 items-center gap-2 rounded-full px-4 font-bold transition-[color,background-color,scale] duration-150 ease-out-strong active:scale-[0.97] hover:cursor-pointer";

const navIcon = "size-5 shrink-0";

async function AdminLink({ variant = "bar" }: { variant?: NavVariant }) {
  const user = await getCurrentUser();
  if (user?.role !== "ADMIN") return null;

  return (
    <NavLink href="/admin" variant={variant}>
      <LayoutDashboard className={navIcon} aria-hidden="true" />
      {/* En el navbar a 768px solo entra el ícono; el texto aparece desde `lg` */}
      <span className={variant === "bar" ? "sr-only lg:not-sr-only" : undefined}>
        Administración
      </span>
    </NavLink>
  );
}

function UserAvatar() {
  return (
    <span className="grid size-11 place-items-center">
      <UserButton appearance={{ elements: { avatarBox: "size-9" } }} />
    </span>
  );
}

// Navbar de desktop (desde `md`)
function DesktopNav() {
  return (
    <nav aria-label="Principal" className="hidden items-center gap-2 md:flex">
      <Show when="signed-out">
        <SignInButton>
          <button className={`${pillBase} text-foreground hover:bg-soft`}>Iniciar sesión</button>
        </SignInButton>
        <SignUpButton>
          <button className={`${pillBase} text-primary hover:bg-soft`}>Registrarse</button>
        </SignUpButton>
      </Show>
      <Show when="signed-in">
        <AdminLink />
        <NavLink href="/dashboard">Mis turnos</NavLink>
      </Show>
      {/* "Reservar turno" siempre a mano, sin tener que volver a la home */}
      <Link
        href="/reservar"
        className={`${pillBase} ml-1 bg-primary text-white shadow-soft hover:bg-primary-hover`}
      >
        <CalendarPlus className={navIcon} aria-hidden="true" />
        Reservar turno
      </Link>
      <Show when="signed-in">
        <UserAvatar />
      </Show>
    </nav>
  );
}

// Celular: avatar afuera (Clerk abre su propio popup para cerrar sesión) y el resto en el
// menú lateral
function MobileNav() {
  return (
    <div className="flex items-center gap-1 md:hidden">
      <Show when="signed-in">
        <UserAvatar />
      </Show>
      <MobileMenu>
        <Link href="/reservar" className={`${buttonPrimary} w-full`}>
          <CalendarPlus className="size-6" aria-hidden="true" />
          Reservar turno
        </Link>

        <nav aria-label="Principal" className="flex flex-col gap-1">
          <NavLink href="/" variant="drawer">
            <House className={navIcon} aria-hidden="true" />
            Inicio
          </NavLink>
          <Show when="signed-in">
            <NavLink href="/dashboard" variant="drawer">
              <CalendarCheck className={navIcon} aria-hidden="true" />
              Mis turnos
            </NavLink>
            <AdminLink variant="drawer" />
          </Show>
        </nav>

        <Show when="signed-out">
          <div className="mt-auto flex flex-col gap-2 border-t border-line/80 pt-6">
            <p className="text-muted">¿Ya reservaste antes? Ingresá para ver tus turnos.</p>
            <SignInButton>
              <button className={`${buttonSecondary} w-full`}>
                <LogIn className="size-5" aria-hidden="true" />
                Iniciar sesión
              </button>
            </SignInButton>
            <SignUpButton>
              <button className={`${pillBase} h-12! w-full justify-center text-primary hover:bg-soft`}>
                Crear una cuenta
              </button>
            </SignUpButton>
          </div>
        </Show>
      </MobileMenu>
    </div>
  );
}

// Lee la sesión del request, así que debe renderizarse dentro de <Suspense>.
export function AuthNav() {
  return (
    <>
      <DesktopNav />
      <MobileNav />
    </>
  );
}
