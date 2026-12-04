import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Nunito, Quicksand } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { AuthNav } from "@/components/auth-nav";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { WhatsAppFab } from "@/components/whatsapp-fab";
import { siteConfig } from "@/config/site";
import "./globals.css";

// Títulos: geométrica y redondeada. Para h1/h2 y el nombre del local.
const quicksand = Quicksand({
  variable: "--font-quicksand",
  subsets: ["latin"],
});

// Cuerpo, botones y formularios: terminaciones redondeadas
const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: siteConfig.name, template: `%s · ${siteConfig.name}` },
  description: siteConfig.description,
};

export const viewport: Viewport = {
  themeColor: "#f4ebdf",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <ClerkProvider
      appearance={{
        variables: {
          colorPrimary: "#4f6f63",
          colorForeground: "#2f2a26",
          colorMutedForeground: "#6b625b",
          colorBackground: "#ffffff",
          colorDanger: "#b5543c",
          fontFamily: "var(--font-nunito)",
          fontSize: "1rem",
          borderRadius: "0.9rem",
        },
        elements: {
          card: { boxShadow: "0 2px 4px rgb(47 42 38 / 0.05), 0 12px 32px -8px rgb(47 42 38 / 0.16)" },
          formButtonPrimary: { height: "3rem", fontSize: "1rem" },
          formFieldInput: { height: "3rem", fontSize: "1rem" },
        },
      }}
    >
      <html
        lang="es"
        className={`${quicksand.variable} ${nunito.variable} h-full antialiased`}
      >
        <body className="flex min-h-full flex-col font-sans">
          <SiteHeader>
            <div className="mx-auto flex h-18 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
              <Link
                href="/"
                className="font-display text-xl leading-tight font-bold text-foreground transition-colors duration-150 hover:text-primary sm:text-2xl"
              >
                {siteConfig.name}
              </Link>
              <Suspense>
                <AuthNav />
              </Suspense>
            </div>
          </SiteHeader>
          <div id="contenido" className="flex flex-1 flex-col">
            {children}
          </div>
          <SiteFooter />
          <Suspense>
            <WhatsAppFab />
          </Suspense>
        </body>
      </html>
    </ClerkProvider>
  );
}
