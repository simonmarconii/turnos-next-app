// Modo de envío de emails por entorno (D029 en docs/DECISIONES.md). Lógica pura: la usa
// `sendEmail` (src/lib/email.ts) y se testea sin red.
//
// - send:     envía normal por Resend.
// - log:      no envía; se loguea destinatario y asunto y se guarda el HTML en `.emails/`.
// - redirect: envía todo a EMAIL_REDIRECT_TO, con el destinatario original en el asunto.
//
// Sin EMAIL_MODE: `send` en producción y `log` en el resto (desarrollo y tests).

export const EMAIL_MODES = ["send", "log", "redirect"] as const;

export type EmailModeConfig =
  | { mode: "send" }
  | { mode: "log" }
  | { mode: "redirect"; redirectTo: string };

export type EmailModeEnv = {
  EMAIL_MODE?: string;
  EMAIL_REDIRECT_TO?: string;
  NODE_ENV?: string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function resolveEmailMode(env: EmailModeEnv): EmailModeConfig {
  const raw = env.EMAIL_MODE?.trim().toLowerCase();

  if (!raw) {
    return env.NODE_ENV === "production" ? { mode: "send" } : { mode: "log" };
  }

  if (raw === "send" || raw === "log") return { mode: raw };

  if (raw === "redirect") {
    const redirectTo = env.EMAIL_REDIRECT_TO?.trim();
    if (!redirectTo) {
      throw new Error("EMAIL_MODE=redirect requiere EMAIL_REDIRECT_TO con un email de destino.");
    }
    if (!EMAIL_PATTERN.test(redirectTo)) {
      throw new Error(`EMAIL_REDIRECT_TO no es un email válido: "${redirectTo}".`);
    }
    return { mode: "redirect", redirectTo };
  }

  throw new Error(
    `EMAIL_MODE inválido: "${env.EMAIL_MODE}". Valores posibles: ${EMAIL_MODES.join(", ")}.`,
  );
}

export type EmailEnvelope = { to: string | string[]; subject: string };

// Destinatario y asunto finales según el modo. En `redirect` el asunto lleva los destinatarios
// originales para saber a quién le habría llegado.
export function applyEmailMode(config: EmailModeConfig, envelope: EmailEnvelope): EmailEnvelope {
  if (config.mode !== "redirect") return envelope;
  const original = Array.isArray(envelope.to) ? envelope.to.join(", ") : envelope.to;
  return { to: config.redirectTo, subject: `[para: ${original}] ${envelope.subject}` };
}

function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
}

// Nombre de archivo para el HTML del modo `log`: AAAAMMDD-HHmmss-mmm-asunto[--destinatario].html
// (hora UTC, para que ordenen solos), reducido a letras, números y guiones. El destinatario va en
// el nombre porque `notifications.ts` manda un email por admin con el mismo asunto en el mismo
// milisegundo: sin él, un archivo pisaba al otro.
export function emailLogFileName(date: Date, subject: string, recipient?: string): string {
  const stamp = date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace("T", "-")
    .replace(".", "-")
    .replace("Z", "");
  const slug = slugify(subject) || "email";
  const to = recipient ? slugify(recipient) : "";
  return to ? `${stamp}-${slug}--${to}.html` : `${stamp}-${slug}.html`;
}
