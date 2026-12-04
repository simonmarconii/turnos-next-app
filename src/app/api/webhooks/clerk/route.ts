import type { NextRequest } from "next/server";
import { verifyWebhook, type WebhookEvent } from "@clerk/nextjs/webhooks";
import type { Prisma } from "@/generated/prisma/client";
import { linkClerkUser } from "@/lib/clerk-users";
import { verifiedPrimaryEmail } from "@/lib/clerk-webhook";
import { prisma } from "@/lib/prisma";

// Webhook de Clerk (D025 en docs/DECISIONES.md). Es pública (ver src/proxy.ts): la autenticidad se
// verifica con la firma svix. Con `user.created` vincula la cuenta de Clerk al `User` de la base por
// email verificado, igual que `getCurrentUser` (D007), que queda como respaldo.

function json(body: unknown, status: number) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

type Outcome = { status: "PROCESSED" | "IGNORED"; note?: string };

async function processEvent(evt: WebhookEvent): Promise<Outcome> {
  if (evt.type !== "user.created") {
    return { status: "IGNORED", note: `Tipo de evento no usado: ${evt.type}` };
  }
  const email = verifiedPrimaryEmail(evt.data);
  if (!email) {
    // Shadow accounts de D006 (email `reserved`): ya las vincula `ensureClerkAccount`
    return { status: "IGNORED", note: "El usuario no tiene un email primario verificado" };
  }
  await linkClerkUser({
    clerkId: evt.data.id,
    email,
    firstName: evt.data.first_name,
    lastName: evt.data.last_name,
  });
  return { status: "PROCESSED" };
}

export async function POST(request: NextRequest) {
  const signingSecret = process.env.CLERK_WEBHOOK_SIGNING_SECRET;
  if (!signingSecret) {
    console.error("Falta la variable de entorno CLERK_WEBHOOK_SIGNING_SECRET");
    return json({ error: "Server misconfiguration" }, 500);
  }

  // 1. Firma (headers svix-id, svix-timestamp y svix-signature)
  let evt: WebhookEvent;
  try {
    evt = await verifyWebhook(request, { signingSecret });
  } catch {
    return json({ error: "Invalid signature" }, 401);
  }

  // `svix-id` se repite en los reintentos: es la clave de idempotencia. Con la firma válida, existe.
  const externalId = request.headers.get("svix-id");
  if (!externalId) return json({ error: "Missing svix-id" }, 400);

  // 2. Registro del evento (idempotencia). Si ya se procesó, es un reintento: no se reprocesa.
  // Si quedó RECEIVED o FAILED, se vuelve a intentar.
  const event = await prisma.webhookEvent.upsert({
    where: { provider_externalId: { provider: "CLERK", externalId } },
    create: {
      provider: "CLERK",
      externalId,
      type: evt.type,
      resourceId: "id" in evt.data && typeof evt.data.id === "string" ? evt.data.id : null,
      payload: evt as unknown as Prisma.InputJsonValue,
    },
    update: {},
  });
  if (event.status === "PROCESSED" || event.status === "IGNORED") {
    return new Response(null, { status: 200 });
  }

  // 3. Procesamiento. Si falla se responde 500 y Clerk (svix) reintenta solo.
  let outcome: Outcome;
  try {
    outcome = await processEvent(evt);
  } catch (error) {
    console.error(`Error procesando el webhook ${event.id} de Clerk`, error);
    await prisma.webhookEvent.update({
      where: { id: event.id },
      data: { status: "FAILED", error: error instanceof Error ? error.message : String(error) },
    });
    return json({ error: "Internal server error" }, 500);
  }

  await prisma.webhookEvent.update({
    where: { id: event.id },
    data: { status: outcome.status, error: outcome.note ?? null, processedAt: new Date() },
  });

  return new Response(null, { status: 200 });
}
