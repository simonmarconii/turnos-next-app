import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { auth, currentUser } from "@clerk/nextjs/server";
import { linkClerkUser } from "@/lib/clerk-users";
import { prisma } from "@/lib/prisma";

// Devuelve el `User` de la base vinculado a la sesión de Clerk, o null si no hay sesión.
// Si todavía no está vinculado, lo busca por email (shadow account o admin del seed) o lo crea.
// El webhook `user.created` (api/webhooks/clerk) hace lo mismo; esto cubre el caso de que
// todavía no haya llegado (D007, D025).
export const getCurrentUser = cache(async () => {
  const { userId } = await auth();
  if (!userId) return null;

  const linked = await prisma.user.findUnique({ where: { clerkId: userId } });
  if (linked) return linked;

  const clerkUser = await currentUser();
  const primaryEmail = clerkUser?.primaryEmailAddress;
  // Solo se vincula por email si Clerk lo verificó: si no, cualquiera podría
  // registrarse con el email de otro y ver sus turnos.
  if (!clerkUser || primaryEmail?.verification?.status !== "verified") return null;

  return linkClerkUser({
    clerkId: userId,
    email: primaryEmail.emailAddress.toLowerCase(),
    firstName: clerkUser.firstName,
    lastName: clerkUser.lastName,
  });
});

// Para Server Actions de administración: null si quien llama no es ADMIN
export async function getAdminUser() {
  const user = await getCurrentUser();
  return user?.role === "ADMIN" ? user : null;
}

// Para páginas de administración: si no es ADMIN, vuelve al home
export async function requireAdmin() {
  const user = await getAdminUser();
  if (!user) redirect("/");
  return user;
}
