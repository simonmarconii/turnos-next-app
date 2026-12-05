import "server-only";

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ReactElement } from "react";
import { render } from "@react-email/render";
import { resend } from "@/lib/resend";
import { applyEmailMode, emailLogFileName, resolveEmailMode } from "@/lib/email-mode";

export type SendEmailInput = {
    to: string | string[];
    subject: string;
    react: ReactElement;
    from?: string;
};

// Carpeta (gitignoreada) donde el modo `log` deja el HTML de cada email.
const EMAIL_LOG_DIR = path.join(process.cwd(), ".emails");

export function formatEmailDateTime(rawDate: Date) {
    const realDate = new Date(rawDate);
    const date = realDate.toLocaleDateString("es-AR", {
        year: "numeric",
        month: "numeric",
        day: "numeric",
        timeZone: "America/Argentina/Buenos_Aires",
    });
    const time = realDate.toLocaleTimeString("es-AR", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        timeZone: "America/Argentina/Buenos_Aires",
    });

    return { date, time };
}

// El modo (EMAIL_MODE) se evalúa solo acá (D029): send, log o redirect.
export async function sendEmail({ to, subject, react, from }: SendEmailInput) {
    const config = resolveEmailMode({
        EMAIL_MODE: process.env.EMAIL_MODE,
        EMAIL_REDIRECT_TO: process.env.EMAIL_REDIRECT_TO,
        NODE_ENV: process.env.NODE_ENV,
    });
    const recipients = Array.isArray(to) ? to.join(", ") : to;

    if (config.mode === "log") {
        await logEmail(recipients, subject, react);
        return null;
    }

    const envelope = applyEmailMode(config, { to, subject });
    if (config.mode === "redirect") {
        console.info(`[email:redirect] "${subject}" para ${recipients}, redirigido a ${envelope.to}`);
    }

    const { data, error } = await resend.emails.send({
        from: from ?? process.env.EMAIL_FROM!,
        to: envelope.to,
        subject: envelope.subject,
        react,
    });

    if (error) throw new Error(error.message);

    return data;
}

async function logEmail(recipients: string, subject: string, react: ReactElement) {
    const file = path.join(EMAIL_LOG_DIR, emailLogFileName(new Date(), subject, recipients));
    try {
        const html = await render(react);
        await mkdir(EMAIL_LOG_DIR, { recursive: true });
        await writeFile(file, html, "utf8");
        console.info(`[email:log] No enviado. Para: ${recipients} · Asunto: "${subject}" · HTML: ${file}`);
    } catch (error) {
        console.info(`[email:log] No enviado. Para: ${recipients} · Asunto: "${subject}"`);
        console.error("[email:log] No se pudo guardar el HTML del email", error);
    }
}
