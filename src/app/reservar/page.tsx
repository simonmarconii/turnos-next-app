import { Suspense } from "react";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatPrice } from "@/lib/format";
import { Skeleton, SkeletonList } from "@/components/skeleton";
import { BookingWizard, type ServiceOption } from "./booking-wizard";

export const metadata: Metadata = { title: "Reservá tu turno" };

async function BookingLoader() {
  const [services, user] = await Promise.all([
    prisma.service.findMany({ where: { isActive: true }, orderBy: { createdAt: "asc" } }),
    getCurrentUser(),
  ]);

  // Decimal no se puede pasar a un Client Component: se manda el precio ya formateado
  const options: ServiceOption[] = services.map((service) => ({
    id: service.id,
    name: service.name,
    description: service.description,
    duration: service.duration,
    priceLabel: formatPrice(service.price.toNumber()),
  }));

  return <BookingWizard services={options} sessionEmail={user?.email ?? null} />;
}

function BookingSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className="mx-auto h-20 w-full" />
      <Skeleton className="h-9 w-64" />
      <SkeletonList label="Cargando servicios…" count={3} itemClassName="h-32" />
    </div>
  );
}

export default function ReservarPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-5 py-10 sm:px-6 sm:py-14">
      <h1 className="text-center font-display text-4xl font-semibold sm:text-5xl">
        Reservá tu turno
      </h1>
      <Suspense fallback={<BookingSkeleton />}>
        <BookingLoader />
      </Suspense>
    </main>
  );
}
