import { describe, expect, it } from "vitest";
import { applyEmailMode, emailLogFileName, resolveEmailMode } from "./email-mode";

describe("resolveEmailMode — valor por defecto según el entorno", () => {
  it("producción sin EMAIL_MODE → send", () => {
    expect(resolveEmailMode({ NODE_ENV: "production" })).toEqual({ mode: "send" });
  });

  it("desarrollo sin EMAIL_MODE → log", () => {
    expect(resolveEmailMode({ NODE_ENV: "development" })).toEqual({ mode: "log" });
  });

  it("test sin EMAIL_MODE → log", () => {
    expect(resolveEmailMode({ NODE_ENV: "test" })).toEqual({ mode: "log" });
  });

  it("sin NODE_ENV ni EMAIL_MODE → log", () => {
    expect(resolveEmailMode({})).toEqual({ mode: "log" });
  });

  it("EMAIL_MODE vacío o solo espacios cuenta como ausente", () => {
    expect(resolveEmailMode({ EMAIL_MODE: "", NODE_ENV: "production" })).toEqual({ mode: "send" });
    expect(resolveEmailMode({ EMAIL_MODE: "   ", NODE_ENV: "production" })).toEqual({ mode: "send" });
    expect(resolveEmailMode({ EMAIL_MODE: "", NODE_ENV: "development" })).toEqual({ mode: "log" });
    expect(resolveEmailMode({ EMAIL_MODE: "  ", NODE_ENV: "development" })).toEqual({ mode: "log" });
  });
});

describe("resolveEmailMode — modos explícitos", () => {
  it("send en desarrollo", () => {
    expect(resolveEmailMode({ EMAIL_MODE: "send", NODE_ENV: "development" })).toEqual({ mode: "send" });
  });

  it("log en producción", () => {
    expect(resolveEmailMode({ EMAIL_MODE: "log", NODE_ENV: "production" })).toEqual({ mode: "log" });
  });

  it("redirect con destino válido", () => {
    expect(
      resolveEmailMode({ EMAIL_MODE: "redirect", EMAIL_REDIRECT_TO: "yo@ejemplo.com", NODE_ENV: "development" }),
    ).toEqual({ mode: "redirect", redirectTo: "yo@ejemplo.com" });
  });

  it("send/log ignoran EMAIL_REDIRECT_TO", () => {
    expect(resolveEmailMode({ EMAIL_MODE: "send", EMAIL_REDIRECT_TO: "yo@ejemplo.com" })).toEqual({ mode: "send" });
    expect(resolveEmailMode({ EMAIL_MODE: "log", EMAIL_REDIRECT_TO: "no-es-email" })).toEqual({ mode: "log" });
  });

  it("acepta mayúsculas y espacios", () => {
    expect(resolveEmailMode({ EMAIL_MODE: "  SEND " })).toEqual({ mode: "send" });
    expect(resolveEmailMode({ EMAIL_MODE: "Log", NODE_ENV: "production" })).toEqual({ mode: "log" });
    expect(resolveEmailMode({ EMAIL_MODE: " ReDiReCt ", EMAIL_REDIRECT_TO: "  yo@ejemplo.com  " })).toEqual({
      mode: "redirect",
      redirectTo: "yo@ejemplo.com",
    });
  });
});

describe("resolveEmailMode — errores", () => {
  it("valor desconocido → error que nombra el valor y los posibles", () => {
    expect(() => resolveEmailMode({ EMAIL_MODE: "mandar" })).toThrow(/EMAIL_MODE inválido: "mandar"/);
    expect(() => resolveEmailMode({ EMAIL_MODE: "mandar" })).toThrow(/send, log, redirect/);
  });

  it("redirect sin EMAIL_REDIRECT_TO → error", () => {
    expect(() => resolveEmailMode({ EMAIL_MODE: "redirect" })).toThrow(/EMAIL_REDIRECT_TO/);
    expect(() => resolveEmailMode({ EMAIL_MODE: "redirect", EMAIL_REDIRECT_TO: "" })).toThrow(/EMAIL_REDIRECT_TO/);
    expect(() => resolveEmailMode({ EMAIL_MODE: "redirect", EMAIL_REDIRECT_TO: "   " })).toThrow(
      /EMAIL_REDIRECT_TO/,
    );
  });

  it("redirect con destino inválido → error", () => {
    for (const bad of ["no-es-email", "yo@", "@ejemplo.com", "yo@ejemplo", "yo @ejemplo.com", "a@b.com, c@d.com"]) {
      expect(() => resolveEmailMode({ EMAIL_MODE: "redirect", EMAIL_REDIRECT_TO: bad })).toThrow(
        /no es un email válido/,
      );
    }
  });
});

describe("applyEmailMode", () => {
  const redirect = { mode: "redirect", redirectTo: "yo@ejemplo.com" } as const;

  it("redirect con un destinatario: va al destino y el asunto lleva el original", () => {
    expect(applyEmailMode(redirect, { to: "cliente@x.com", subject: "Turno confirmado" })).toEqual({
      to: "yo@ejemplo.com",
      subject: "[para: cliente@x.com] Turno confirmado",
    });
  });

  it("redirect con varios destinatarios: los lista separados por coma", () => {
    expect(applyEmailMode(redirect, { to: ["a@x.com", "b@x.com"], subject: "Nuevo turno" })).toEqual({
      to: "yo@ejemplo.com",
      subject: "[para: a@x.com, b@x.com] Nuevo turno",
    });
  });

  it("redirect con array de un elemento", () => {
    expect(applyEmailMode(redirect, { to: ["a@x.com"], subject: "S" })).toEqual({
      to: "yo@ejemplo.com",
      subject: "[para: a@x.com] S",
    });
  });

  it("send y log no tocan el envelope", () => {
    const single = { to: "cliente@x.com", subject: "Turno confirmado" };
    const multi = { to: ["a@x.com", "b@x.com"], subject: "Nuevo turno" };
    expect(applyEmailMode({ mode: "send" }, single)).toEqual(single);
    expect(applyEmailMode({ mode: "log" }, single)).toEqual(single);
    expect(applyEmailMode({ mode: "send" }, multi)).toEqual(multi);
    expect(applyEmailMode({ mode: "log" }, multi)).toEqual(multi);
  });
});

describe("emailLogFileName", () => {
  const now = new Date("2026-03-07T09:05:03.042Z");

  it("formato AAAAMMDD-HHmmss-mmm-slug.html en UTC", () => {
    expect(emailLogFileName(now, "Turno confirmado")).toBe("20260307-090503-042-turno-confirmado.html");
  });

  it("usa hora UTC aunque el local sea otra zona", () => {
    // 23:30 en Buenos Aires (UTC-3) es el día siguiente en UTC.
    const d = new Date("2026-12-31T23:30:00-03:00");
    expect(emailLogFileName(d, "x")).toBe("20270101-023000-000-x.html");
  });

  it("quita acentos y eñes", () => {
    expect(emailLogFileName(now, "Reprogramación del turno: mañana")).toBe(
      "20260307-090503-042-reprogramacion-del-turno-manana.html",
    );
  });

  it("caracteres raros se reducen a guiones sin repetir ni en los bordes", () => {
    expect(emailLogFileName(now, "  ¡Hola!!  Turno #12 / $500 — ok?  ")).toBe(
      "20260307-090503-042-hola-turno-12-500-ok.html",
    );
  });

  it("asunto vacío o solo símbolos → email", () => {
    expect(emailLogFileName(now, "")).toBe("20260307-090503-042-email.html");
    expect(emailLogFileName(now, "¡¿!? —")).toBe("20260307-090503-042-email.html");
  });

  it("slug de máximo 60 caracteres y sin guion final tras cortar", () => {
    const long = "a".repeat(59) + " bbbbbbbbbb";
    const name = emailLogFileName(now, long);
    const slug = name.replace(/^\d{8}-\d{6}-\d{3}-/, "").replace(/\.html$/, "");
    expect(slug).toBe("a".repeat(59));
    expect(slug.length).toBeLessThanOrEqual(60);

    const name2 = emailLogFileName(now, "palabra ".repeat(20));
    const slug2 = name2.replace(/^\d{8}-\d{6}-\d{3}-/, "").replace(/\.html$/, "");
    expect(slug2.length).toBeLessThanOrEqual(60);
    expect(slug2).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("solo a-z, 0-9 y guiones en el slug", () => {
    const name = emailLogFileName(now, "Ünïcödé ÇÅ 漢字 Turno");
    expect(name).toMatch(/^\d{8}-\d{6}-\d{3}-[a-z0-9-]+\.html$/);
    expect(name).toBe("20260307-090503-042-unicode-ca-turno.html");
  });

  it("con destinatario, lo agrega al nombre para que dos admins no se pisen", () => {
    const a = emailLogFileName(now, "Reservaron un turno", "Admin.Uno+x@Gmail.com");
    const b = emailLogFileName(now, "Reservaron un turno", "admin2@gmail.com");
    expect(a).toBe("20260307-090503-042-reservaron-un-turno--admin-uno-x-gmail-com.html");
    expect(a).not.toBe(b);
  });

  it("destinatario vacío o sin caracteres válidos → nombre sin sufijo", () => {
    expect(emailLogFileName(now, "Turno", "")).toBe("20260307-090503-042-turno.html");
    expect(emailLogFileName(now, "Turno", "@@")).toBe("20260307-090503-042-turno.html");
  });
});
