import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  CalendarPlus,
  Footprints,
  HandHeart,
  Scissors,
  ShieldCheck,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { instagramUrl, siteConfig, whatsappUrl } from "@/config/site";
import { PhotoCarousel, type CarouselPhoto } from "@/components/photo-carousel";
import { Reveal } from "@/components/reveal";
import { InstagramIcon, WhatsAppIcon } from "@/components/icons";
import { buttonPrimary } from "@/components/ui";

// Contenido informativo fijo: los servicios con precio se cargan desde el panel de administración.
const treatments: { name: string; description: string; icon: LucideIcon }[] = [
  {
    name: "Corte de uñas",
    description: "Corte y limado correcto para prevenir uñas encarnadas y molestias.",
    icon: Scissors,
  },
  {
    name: "Onicomicosis",
    description: "Tratamiento de hongos en las uñas.",
    icon: ShieldCheck,
  },
  {
    name: "Onicocriptosis",
    description: "Tratamiento de la uña encarnada.",
    icon: HandHeart,
  },
  {
    name: "Hiperqueratosis",
    description: "Eliminación de callosidades y durezas.",
    icon: Footprints,
  },
];

// Datos concretos del sistema de reservas (nada de promesas que no se puedan cumplir)
const highlights: { text: string; icon: LucideIcon }[] = [
  { text: "Reservá online en pocos minutos", icon: CalendarCheck },
  { text: "Pagás en el local o con Mercado Pago", icon: Wallet },
];

// Fotos de Unsplash (licencia libre, no requiere atribución): Rune Enstad (las dos primeras) y
// Mayur Roxan. Están en public/carrusel.
const heroPhotos: CarouselPhoto[] = [
  { src: "/carrusel/pies-flores.jpg", alt: "Pies en un baño de agua tibia con flores" },
  {
    src: "/carrusel/cuidado-pies.jpg",
    alt: "Profesional con guantes realizando un tratamiento en un pie",
  },
];

function SectionTitle({ eyebrow, children }: { eyebrow: string; children: React.ReactNode }) {
  return (
    <Reveal className="flex flex-col items-center gap-3 text-center">
      <span className="text-sm font-bold tracking-[0.18em] text-accent uppercase">{eyebrow}</span>
      <h2 className="font-display text-4xl font-semibold text-balance text-foreground sm:text-5xl">
        {children}
      </h2>
    </Reveal>
  );
}

// Retraso escalonado de la entrada del hero (al cargar la página, no al scrollear)
const heroDelay = (step: number) => ({ animationDelay: `${step * 70}ms` });

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      {/* --- Hero --- */}
      <section className="relative overflow-hidden px-6 pt-8 pb-20 sm:pt-12 md:flex md:min-h-[calc(100svh-4.5rem)] md:items-center md:py-16">
        {/* Halo decorativo de fondo */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 -right-40 size-[36rem] rounded-full bg-soft/70 blur-3xl"
        />
        <div className="relative mx-auto grid w-full max-w-5xl items-center gap-10 md:grid-cols-[1.1fr_1fr] md:gap-14">
          <div className="flex flex-col items-center gap-6 text-center md:items-start md:text-left">
            <h1
              className="animate-fade-up font-display text-[2.6rem] leading-[1.1] font-semibold text-balance text-foreground sm:text-6xl"
              style={heroDelay(1)}
            >
              Tus pies, en manos profesionales
            </h1>
            <p
              className="max-w-lg animate-fade-up text-xl text-pretty text-muted"
              style={heroDelay(2)}
            >
              Atención podológica con higiene, cuidado y calidez. Reservá tu turno online en
              minutos.
            </p>
            <div
              className="flex w-full animate-fade-up flex-col gap-3 sm:w-auto sm:flex-row"
              style={heroDelay(3)}
            >
              <Link href="/reservar" className={`${buttonPrimary} h-16! px-10! text-lg!`}>
                <CalendarPlus className="size-6" aria-hidden="true" />
                Reservá tu turno
              </Link>
            </div>
          </div>
          <div className="animate-fade-up" style={heroDelay(2)}>
            <PhotoCarousel photos={heroPhotos} />
          </div>
        </div>
      </section>

      {/* --- Tratamientos --- */}
      <section className="bg-soft px-6 py-20 sm:py-28">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-12 sm:gap-16">
          <SectionTitle eyebrow="Tratamientos">¿Qué hacemos?</SectionTitle>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {treatments.map(({ name, description, icon: Icon }, index) => (
              <Reveal
                as="li"
                key={name}
                delay={index * 70}
                className="flex flex-col items-center gap-4 rounded-3xl border border-line/80 bg-surface p-7 text-center shadow-soft"
              >
                <span className="grid size-16 place-items-center rounded-full bg-soft">
                  <Icon className="size-8 text-primary" strokeWidth={1.5} aria-hidden="true" />
                </span>
                <h3 className="font-display text-xl font-bold text-foreground">{name}</h3>
                <p className="text-muted">{description}</p>
              </Reveal>
            ))}
          </ul>
          <Reveal className="flex justify-center">
            <Link href="/reservar" className={buttonPrimary}>
              Ver servicios y reservar
              <ArrowRight className="size-5" aria-hidden="true" />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* --- Contacto --- */}
      <section className="px-6 py-20 sm:py-28">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-12 sm:gap-16">
          <SectionTitle eyebrow="Contacto">¿Tenés alguna duda?</SectionTitle>
          <div className="grid gap-5 sm:grid-cols-2">
            <ContactCard
              href={whatsappUrl}
              icon={<WhatsAppIcon className="size-8 text-whatsapp" />}
              label="WhatsApp"
              value={siteConfig.whatsappDisplay}
              hint=""
              delay={0}
            />
            <ContactCard
              href={instagramUrl}
              icon={<InstagramIcon className="size-8 text-primary" />}
              label="Instagram"
              value={`@${siteConfig.instagramUser}`}
              hint=""
              delay={70}
            />
          </div>
        </div>
      </section>
    </main>
  );
}

function ContactCard({
  href,
  icon,
  label,
  value,
  hint,
  delay,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
  value: string;
  hint: string;
  delay: number;
}) {
  return (
    <Reveal delay={delay}>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="group motion-press flex h-full items-center gap-5 rounded-3xl border-2 border-line/80 bg-surface p-6 shadow-soft transition-[border-color,box-shadow,scale] duration-150 ease-out-strong hover:border-primary hover:shadow-lifted active:scale-[0.98]"
      >
        <span className="grid size-16 shrink-0 place-items-center rounded-full bg-soft">{icon}</span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-sm font-bold text-muted">{label}</span>
          <span className="truncate text-lg font-bold text-foreground">{value}</span>
          <span className="text-muted">{hint}</span>
        </span>
        <ArrowRight
          className="size-6 shrink-0 text-primary transition-transform duration-200 ease-out-strong group-hover:translate-x-1"
          aria-hidden="true"
        />
      </a>
    </Reveal>
  );
}
