import { describe, expect, it } from "vitest";
import {
  canCancel,
  canComplete,
  canRegisterPayment,
  canReschedule,
  effectiveStatus,
  isActiveStatus,
  isHoldExpired,
  isWithinChangeLimit,
  paymentLabel,
  parseRescheduleReason,
  RESCHEDULE_REASON_MAX_LENGTH,
} from "@/lib/appointments";

const now = new Date("2026-12-04T12:00:00Z");
const hours = (h: number) => new Date(now.getTime() + h * 3_600_000);

describe("isWithinChangeLimit (24 hs)", () => {
  it("permite cambios con 24 hs o más de anticipación", () => {
    expect(isWithinChangeLimit(hours(24), now)).toBe(true);
    expect(isWithinChangeLimit(hours(48), now)).toBe(true);
  });

  it("no permite cambios con menos de 24 hs", () => {
    expect(isWithinChangeLimit(hours(23.9), now)).toBe(false);
    expect(isWithinChangeLimit(hours(-1), now)).toBe(false);
  });
});

describe("isHoldExpired", () => {
  it("vence un PENDING_PAYMENT con la reserva vencida, justo en el límite o sin vencimiento", () => {
    expect(isHoldExpired({ status: "PENDING_PAYMENT", reservedUntil: hours(-0.1) }, now)).toBe(true);
    expect(isHoldExpired({ status: "PENDING_PAYMENT", reservedUntil: now }, now)).toBe(true);
    expect(isHoldExpired({ status: "PENDING_PAYMENT", reservedUntil: null }, now)).toBe(true);
  });

  it("no vence un PENDING_PAYMENT con la reserva vigente", () => {
    expect(isHoldExpired({ status: "PENDING_PAYMENT", reservedUntil: hours(0.1) }, now)).toBe(false);
  });

  it("no aplica a otros estados aunque tengan una fecha vieja", () => {
    for (const status of ["PENDING", "CONFIRMED", "CANCELLED", "EXPIRED"] as const) {
      expect(isHoldExpired({ status, reservedUntil: hours(-1) }, now)).toBe(false);
    }
  });
});

describe("effectiveStatus", () => {
  it("un PENDING_PAYMENT con la reserva vencida se ve como EXPIRED", () => {
    expect(effectiveStatus({ status: "PENDING_PAYMENT", reservedUntil: hours(-0.1) }, now)).toBe(
      "EXPIRED",
    );
    expect(effectiveStatus({ status: "PENDING_PAYMENT", reservedUntil: null }, now)).toBe("EXPIRED");
  });

  it("un PENDING_PAYMENT con la reserva vigente no cambia", () => {
    expect(effectiveStatus({ status: "PENDING_PAYMENT", reservedUntil: hours(0.1) }, now)).toBe(
      "PENDING_PAYMENT",
    );
  });

  it("los demás estados no cambian", () => {
    expect(effectiveStatus({ status: "CONFIRMED", reservedUntil: null }, now)).toBe("CONFIRMED");
  });
});

describe("permisos por estado", () => {
  it("se puede cancelar un turno esperando pago, pero no reprogramarlo", () => {
    expect(canCancel("PENDING_PAYMENT")).toBe(true);
    expect(canReschedule("PENDING_PAYMENT")).toBe(false);
  });

  it("no hay acciones sobre turnos cancelados, vencidos o realizados", () => {
    for (const status of ["CANCELLED", "EXPIRED", "COMPLETED"] as const) {
      expect(canCancel(status)).toBe(false);
      expect(canReschedule(status)).toBe(false);
      expect(canComplete(status)).toBe(false);
      expect(isActiveStatus(status)).toBe(false);
    }
  });

  it("registrar cobro solo aplica a pagos en el local pendientes", () => {
    const inStorePending = [{ method: "IN_STORE", status: "PENDING" }] as const;
    expect(canRegisterPayment({ status: "COMPLETED", payments: [...inStorePending] })).toBe(true);
    expect(canRegisterPayment({ status: "CANCELLED", payments: [...inStorePending] })).toBe(false);
    expect(
      canRegisterPayment({
        status: "CONFIRMED",
        payments: [{ method: "MERCADO_PAGO", status: "PENDING" }],
      }),
    ).toBe(false);
  });
});

describe("paymentLabel", () => {
  it("prioriza el pago aprobado", () => {
    expect(
      paymentLabel([
        { method: "MERCADO_PAGO", status: "REJECTED" },
        { method: "MERCADO_PAGO", status: "PAID" },
      ]),
    ).toBe("Pagado con Mercado Pago");
  });

  it("describe pagos en el local y la ausencia de pagos", () => {
    expect(paymentLabel([{ method: "IN_STORE", status: "PENDING" }])).toBe("Pago en el local");
    expect(paymentLabel([{ method: "IN_STORE", status: "PAID" }])).toBe("Pagado en el local");
    expect(paymentLabel([])).toBe("Sin pago registrado");
  });
});

describe("parseRescheduleReason (motivo opcional, D027)", () => {
  it("el límite es de 300 caracteres", () => {
    expect(RESCHEDULE_REASON_MAX_LENGTH).toBe(300);
  });

  it("lo que no es texto se toma como sin motivo", () => {
    expect(parseRescheduleReason(undefined)).toEqual({ ok: true, reason: null });
    expect(parseRescheduleReason(null)).toEqual({ ok: true, reason: null });
    expect(parseRescheduleReason(42)).toEqual({ ok: true, reason: null });
  });

  it("vacío o solo espacios y saltos de línea → sin motivo", () => {
    expect(parseRescheduleReason("")).toEqual({ ok: true, reason: null });
    expect(parseRescheduleReason("   \n ")).toEqual({ ok: true, reason: null });
  });

  it("recorta y colapsa espacios y saltos de línea", () => {
    expect(parseRescheduleReason("  hola \n\n mundo  ")).toEqual({ ok: true, reason: "hola mundo" });
  });

  it("acepta exactamente 300 caracteres", () => {
    const text = "a".repeat(300);
    expect(parseRescheduleReason(text)).toEqual({ ok: true, reason: text });
  });

  it("rechaza 301 caracteres con el mensaje", () => {
    expect(parseRescheduleReason("a".repeat(301))).toEqual({
      ok: false,
      message: "El motivo puede tener hasta 300 caracteres.",
    });
  });

  it("cuenta el largo después de normalizar", () => {
    // 150 letras separadas por 3 espacios: 598 caracteres crudos, 299 normalizados
    const words = Array<string>(150).fill("x");
    const raw = `  ${words.join("   ")}  \n`;
    expect(raw.length).toBeGreaterThan(300);
    expect(parseRescheduleReason(raw)).toEqual({ ok: true, reason: words.join(" ") });
    expect(words.join(" ")).toHaveLength(299);
  });
});
