// Lógica pura del webhook de Clerk (D025 en docs/DECISIONES.md). Sin base de datos ni red, para
// poder testearla con Vitest.

// Lo mínimo del `UserJSON` de Clerk que hace falta para vincular la cuenta
export type ClerkUserPayload = {
  primary_email_address_id: string | null;
  email_addresses: {
    id: string;
    email_address: string;
    verification: { status: string } | null;
  }[];
};

// Email primario en minúsculas, solo si Clerk lo verificó (misma regla que D007): si no, cualquiera
// podría registrarse con el email de otro y quedarse con sus turnos. Las shadow accounts de D006
// (email `reserved`) dan null: esas ya las vincula `ensureClerkAccount` al reservar.
export function verifiedPrimaryEmail(user: ClerkUserPayload): string | null {
  const primary = user.email_addresses.find(
    (address) => address.id === user.primary_email_address_id,
  );
  if (!primary || primary.verification?.status !== "verified") return null;
  return primary.email_address.trim().toLowerCase();
}
