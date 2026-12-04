import { describe, expect, it } from "vitest";
import { verifiedPrimaryEmail, type ClerkUserPayload } from "./clerk-webhook";

function user(overrides: Partial<ClerkUserPayload> = {}): ClerkUserPayload {
  return {
    primary_email_address_id: "idn_1",
    email_addresses: [
      { id: "idn_1", email_address: "Ana@Example.com", verification: { status: "verified" } },
    ],
    ...overrides,
  };
}

describe("verifiedPrimaryEmail", () => {
  it("devuelve el email primario verificado en minúsculas", () => {
    expect(verifiedPrimaryEmail(user())).toBe("ana@example.com");
  });

  it("devuelve null si el email primario no está verificado", () => {
    expect(
      verifiedPrimaryEmail(
        user({
          email_addresses: [
            { id: "idn_1", email_address: "ana@example.com", verification: { status: "unverified" } },
          ],
        }),
      ),
    ).toBeNull();
  });

  it("devuelve null si el email no tiene verificación (shadow account reservada)", () => {
    expect(
      verifiedPrimaryEmail(
        user({ email_addresses: [{ id: "idn_1", email_address: "ana@example.com", verification: null }] }),
      ),
    ).toBeNull();
  });

  it("devuelve null si no hay email primario", () => {
    expect(verifiedPrimaryEmail(user({ primary_email_address_id: null }))).toBeNull();
  });

  it("recorta espacios del email primario", () => {
    expect(
      verifiedPrimaryEmail(
        user({
          email_addresses: [
            { id: "idn_1", email_address: "  Ana@Example.com ", verification: { status: "verified" } },
          ],
        }),
      ),
    ).toBe("ana@example.com");
  });

  it("devuelve null si el id primario no está en la lista de emails", () => {
    expect(verifiedPrimaryEmail(user({ primary_email_address_id: "idn_9" }))).toBeNull();
  });

  it("devuelve null si no hay emails", () => {
    expect(verifiedPrimaryEmail(user({ email_addresses: [] }))).toBeNull();
  });

  it("elige el primario verificado aunque haya otros emails", () => {
    expect(
      verifiedPrimaryEmail(
        user({
          primary_email_address_id: "idn_2",
          email_addresses: [
            { id: "idn_1", email_address: "otro@example.com", verification: { status: "unverified" } },
            { id: "idn_2", email_address: "Ana@Example.com", verification: { status: "verified" } },
          ],
        }),
      ),
    ).toBe("ana@example.com");
  });

  it("ignora emails verificados que no son el primario", () => {
    expect(
      verifiedPrimaryEmail(
        user({
          primary_email_address_id: "idn_2",
          email_addresses: [
            { id: "idn_1", email_address: "otro@example.com", verification: { status: "verified" } },
            { id: "idn_2", email_address: "ana@example.com", verification: { status: "unverified" } },
          ],
        }),
      ),
    ).toBeNull();
  });
});
