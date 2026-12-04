import type { NextRequest } from "next/server";
import { expireStaleReservationsNow } from "@/lib/reservation-expiry";

// Barrido diario de respaldo de las reservas de Mercado Pago vencidas (D026 en docs/DECISIONES.md).
// Lo dispara el cron de Vercel (vercel.json), que manda `Authorization: Bearer ${CRON_SECRET}`. Es
// pública en src/proxy.ts: se autentica con ese secreto, no con sesión.

function json(body: unknown, status: number) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: NextRequest) {
  // Leer los headers primero hace que la ruta corra en cada request (nunca se prerenderiza)
  const authorization = request.headers.get("authorization");

  const secret = process.env.CRON_SECRET;
  if (!secret) {
    console.error("Falta la variable de entorno CRON_SECRET");
    return json({ error: "Server misconfiguration" }, 500);
  }
  if (authorization !== `Bearer ${secret}`) {
    return json({ error: "Unauthorized" }, 401);
  }

  const expired = await expireStaleReservationsNow();
  if (expired === null) return json({ error: "No se pudieron vencer las reservas" }, 500);
  return json({ expired }, 200);
}
