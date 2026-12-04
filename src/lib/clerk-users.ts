import "server-only";

import { prisma } from "@/lib/prisma";

// Vincula una cuenta de Clerk con el `User` de la base (D007, D025). Lo usan `getCurrentUser` y el
// webhook `user.created`. El email tiene que venir ya verificado por Clerk y en minúsculas.
// - Si ya hay un `User` con ese `clerkId`, se devuelve sin cambios.
// - Si no, se busca por email (shadow account o admin del seed) y se le pone el `clerkId`, o se crea.
export async function linkClerkUser(input: {
  clerkId: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
}) {
  const linked = await prisma.user.findUnique({ where: { clerkId: input.clerkId } });
  if (linked) return linked;

  return prisma.user.upsert({
    where: { email: input.email },
    update: {
      clerkId: input.clerkId,
      firstName: input.firstName ?? undefined,
      lastName: input.lastName ?? undefined,
    },
    create: {
      clerkId: input.clerkId,
      email: input.email,
      firstName: input.firstName ?? "",
      lastName: input.lastName ?? "",
    },
  });
}
