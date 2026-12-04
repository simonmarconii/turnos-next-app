import { cacheLife } from "next/cache";
import { instagramUrl, siteConfig, whatsappUrl } from "@/config/site";
import { InstagramIcon, WhatsAppIcon } from "@/components/icons";

const footerLink =
  "inline-flex min-h-11 items-center gap-2 rounded-full font-semibold text-foreground transition-colors duration-150 hover:text-primary";

// Con Cache Components no se puede leer la fecha en el shell estático sin cachearla;
// el año se recalcula como mucho una vez por día.
export async function SiteFooter() {
  "use cache";
  cacheLife("days");

  return (
    <footer className="border-t border-accent/30 bg-sand">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-8 px-6 py-12 text-center md:flex-row md:items-start md:justify-between md:text-left">
        <div className="flex max-w-xs flex-col items-center gap-2 md:items-start">
          <p className="font-display text-2xl font-semibold">{siteConfig.name}</p>
          <p className="text-muted">{siteConfig.description}</p>
        </div>

        <nav aria-label="Enlaces del pie" className="flex flex-col items-center gap-1 md:items-start">
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className={footerLink}>
            <WhatsAppIcon className="size-5 text-whatsapp" />
            {siteConfig.whatsappDisplay}
          </a>
          <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className={footerLink}>
            <InstagramIcon className="size-5 text-primary" />@{siteConfig.instagramUser}
          </a>
        </nav>
      </div>
      <p className="border-t border-accent/20 px-6 py-5 text-center text-sm text-muted">
        © {new Date().getFullYear()} {siteConfig.name}. Todos los derechos reservados.
      </p>
    </footer>
  );
}
