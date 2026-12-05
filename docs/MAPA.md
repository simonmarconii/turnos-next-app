# Mapa del proyecto

Guía para programadores y asistentes que van a modificar la app: qué hay en cada carpeta, cómo se
conectan las piezas y qué convenciones seguir. El estado funcional está en `ESTADO.md` y el porqué
de cada cosa en `DECISIONES.md`. Si este mapa y el código difieren, gana el código (y se corrige el
mapa en `/cierre`).

## Raíz

| Archivo / carpeta | Para qué |
|---|---|
| `CLAUDE.md` | Instrucciones para Claude Code: stack, comandos, docs y flujo de trabajo |
| `AGENTS.md` | Bloque que escribe `next dev`: Next 16 cambia APIs, leer `node_modules/next/dist/docs/` antes de usar algo de Next |
| `package.json` | Scripts (ver "Comandos") |
| `next.config.ts` | `cacheComponents: true`, `partialPrefetching: true`, `turbopack.root`, regla de Tailwind para `*.css` |
| `prisma7.config.ts` | Config de la CLI de Prisma: carga `.env.local`, usa `DIRECT_URL`, seed con `tsx prisma/seed.ts` |
| `vitest.config.mts` | Tests: entorno node, `src/**/*.test.ts`, alias `@` y stub de `server-only` (`test/server-only-stub.ts`) |
| `vercel.json` | Cron de Vercel: `GET /api/cron/expire-reservations` todos los días a las 09:00 UTC (06:00 AR), ver D026 |
| `eslint.config.mjs` | Flat config de `eslint-config-next`; ignora `src/generated/**` |
| `tsconfig.json` | Estricto, alias `@/*` → `./src/*` |
| `supabase/` | Config local de la CLI de Supabase (`config.toml`) |
| `.emails/` | HTML de los emails del modo `log` (D029). Gitignoreado; se puede borrar |
| `.env.local` | Única fuente de variables (no se commitea). No hay `.env.example` todavía (T010) |
| `docs/` | Documentación viva (ver `CLAUDE.md`) |
| `.claude/skills/` | `inicio`, `cierre`, `confirmar` (flujo de trabajo) y skills de apoyo (`emil-design-eng`, `vercel-react-best-practices`) |
| `.claude/agents/` | Subagentes `ui-ux` y `tester` |

## Comandos

```bash
npm run dev          # desarrollo (http://localhost:3000)
npm run build        # build de producción + type-check
npm run lint         # ESLint
npm test             # Vitest, una pasada
npm run test:watch   # Vitest en modo watch
npm run db:generate  # cliente de Prisma en src/generated/prisma (también en postinstall)
npm run db:migrate   # prisma migrate dev
npm run db:deploy    # prisma migrate deploy
npm run db:seed      # 5 servicios de ejemplo + usuario ADMIN (ADMIN_EMAIL); idempotente
npm run db:studio    # Prisma Studio
```

## Rutas (`src/app`)

La autenticación se decide en `src/proxy.ts` (reemplazo de `middleware` en Next 16) con
`clerkMiddleware`. **Públicas:** `/`, `/sign-in(.*)`, `/sign-up(.*)`, `/reservar(.*)`,
`/api/webhooks(.*)`, `/api/cron(.*)`. Todo lo demás llama a `auth.protect()`. Una ruta pública nueva se agrega a
`isPublicRoute`.

| Ruta | Archivos | Acceso | Qué hace |
|---|---|---|---|
| layout raíz | `layout.tsx`, `globals.css` | — | `ClerkProvider` con tema, fuentes Quicksand/Nunito, `SiteHeader` + `AuthNav` (en Suspense), `SiteFooter`, `WhatsAppFab` |
| `/` | `page.tsx` | Pública | Home estática: hero con carrusel, "¿Qué hacemos?", contacto (datos de `config/site`) |
| `/reservar` | `page.tsx`, `booking-wizard.tsx`, `actions.ts` | Pública | Wizard `service → datetime → identity → summary → done` (`identity` se saltea con sesión) |
| `/reservar/pago` | `page.tsx`, `auto-refresh.tsx`, `actions.ts` | Pública | `back_url` de MP: muestra el estado de la base y sincroniza el pago si hace falta |
| `/dashboard` | `page.tsx`, `appointment-card.tsx`, `actions.ts` | Sesión | "Mis turnos": próximos (con acciones) e historial |
| `/admin` | `page.tsx`, `appointments-panel.tsx`, `services-panel.tsx`, `blocks-panel.tsx`, `actions.ts` | ADMIN (`requireAdmin` redirige a `/`) | Turnos (filtros en la URL `?estado=&desde=&hasta=`), servicios y bloqueos |
| `/sign-in`, `/sign-up` | `[[...sign-in]]/page.tsx`, `[[...sign-up]]/page.tsx` | Pública | Componentes de Clerk |
| `POST /api/webhooks/mercadopago` | `api/webhooks/mercadopago/route.ts` | Pública (firma MP) | Webhook de pagos |
| `POST /api/webhooks/clerk` | `api/webhooks/clerk/route.ts` | Pública (firma svix) | Webhook de Clerk: `user.created` vincula/crea el `User` por email verificado (D025); otros eventos `IGNORED` |
| `GET /api/cron/expire-reservations` | `api/cron/expire-reservations/route.ts` | Pública (`Authorization: Bearer ${CRON_SECRET}`) | Barrido diario de reservas de MP vencidas (D026). Sin secreto → 500, token inválido → 401, OK → `{expired: n}` |

### Server Actions
Viven en un `actions.ts` con `"use server"` junto a cada ruta. Validan cada argumento (typeof/regex o
Zod), vuelven a chequear permisos (sesión, dueño del turno o rol ADMIN) y devuelven
`ActionResult = {ok:true} | {ok:false, message}` (`src/lib/appointments.ts`) o una variante propia.
Después de mutar llaman a `revalidatePath` y mandan emails en `after()`.

- `reservar/actions.ts`: `getAvailabilityAction`, `createInStoreBookingAction`, `createCheckout`.
  Internos: `resolveUser` (upsert del shadow user), `ensureClerkAccount`, `prepareBooking`,
  `reserveAppointment` (transacción + `lockSchedule` + `expireStaleReservations` + `isSlotAvailable`).
- `reservar/pago/actions.ts`: `releasePendingPaymentAction` ("Elegir otro medio de pago").
- `dashboard/actions.ts`: `cancelAppointmentAction`, `getRescheduleAvailabilityAction`,
  `rescheduleAppointmentAction(id, start, reason?)` (dueño + regla de 24 hs).
- `admin/actions.ts`: `adminCancelAppointmentAction`, `adminGetRescheduleAvailabilityAction`,
  `adminRescheduleAppointmentAction(id, start, reason?)`, `completeAppointmentAction`, `registerPaymentAction`,
  `saveServiceAction`, `setServiceActiveAction`, `createBlockAction` (devuelve `conflicts[]`),
  `deleteBlockAction`.

## Lógica (`src/lib`)

| Archivo | Responsabilidad |
|---|---|
| `prisma.ts` | Cliente `prisma` (adapter `PrismaPg` sobre `DATABASE_URL`), singleton global fuera de producción. Importar tipos de `@/generated/prisma/client` |
| `auth.ts` | `getCurrentUser()` (cacheado; vincula por email verificado con `linkClerkUser`), `getAdminUser()` (para actions), `requireAdmin()` (para páginas) |
| `clerk-users.ts` | `linkClerkUser({clerkId, email, firstName, lastName})`: única regla de vinculación Clerk ↔ `User` (usada por `getCurrentUser` y el webhook de Clerk) |
| `clerk-webhook.ts` | Lógica pura del webhook de Clerk: `verifiedPrimaryEmail(userJSON)` (email primario verificado en minúsculas, o null) |
| `availability.ts` | `getAvailability(db, duración, {range?, excludeAppointmentId?})`, `isSlotAvailable`, `lockSchedule(tx)` (advisory lock), `bookingWindow`, `OCCUPYING_STATUSES` |
| `appointment-mutations.ts` | `cancelAppointment`, `rescheduleAppointment` (mantiene la duración reservada), `bookedDurationMinutes`, `parseStart` |
| `appointments.ts` | Reglas puras compartidas cliente/servidor: `canCancel`, `canReschedule`, `canComplete`, `canRegisterPayment`, `isActiveStatus`, `isWithinChangeLimit`, `paymentLabel`, `isHoldExpired`, `effectiveStatus`, `parseRescheduleReason` + `RESCHEDULE_REASON_MAX_LENGTH` (motivo opcional al reprogramar, D027) |
| `reservation-expiry.ts` | Vencimiento persistido (D026): `expireStaleReservations(tx, now?)` (requiere `lockSchedule` ya tomado; `PENDING_PAYMENT` vencido → `EXPIRED`, `Payment` MP `PENDING` → `CANCELLED`) y `expireStaleReservationsNow()` (`connection()` + transacción con lock; loguea y devuelve null si falla). Lo usan `reserveAppointment`, `/admin`, `/dashboard`, `/reservar/pago` y el cron |
| `dates.ts` | Fechas en la zona del local: `DateKey` ("YYYY-MM-DD"), `dateKeyInZone`, `zonedTime(key, minutos)` (hora local → UTC), `addDays`, `addMonths`, `formatTime`, `formatLongDate`, `formatDay`, `formatMonth`, `formatDateBadge` |
| `format.ts` | `formatPrice` (ARS, es-AR) |
| `mercadopago.ts` | Cliente del SDK de MP |
| `mercadopago-payments.ts` | `syncMercadoPagoPayment(mpPaymentId)` (consulta la API, actualiza `Payment` y turno con lock) y `notifySyncOutcome` |
| `notifications.ts` | `notifyBooked`, `notifyRescheduled` (con `reason` opcional, D027), `notifyCancelled`, `notifyPaidWithoutSlot`. Nunca tiran error; usar en `after()` |
| `email.ts`, `resend.ts` | `sendEmail` sobre Resend (`EMAIL_FROM`): aplica `EMAIL_MODE` (D029). En `log` renderiza con `@react-email/render` y guarda el HTML en `.emails/`; en `redirect` manda a `EMAIL_REDIRECT_TO`. `email.ts` importa `server-only` |
| `email-mode.ts` | Lógica pura de D029: `resolveEmailMode(env)` (default por `NODE_ENV`, error si la config es inválida), `applyEmailMode(config, {to, subject})`, `emailLogFileName(date, subject, recipient?)` |
| `supabase/*` | Clientes de Supabase **sin uso** (T010) |

## Componentes (`src/components`)

`ui.ts` tiene las clases base (`buttonPrimary`, `buttonSecondary`, `buttonDanger`, `buttonSmall`,
`buttonGhost`, `card`, `cardInteractive`, `input`): usarlas antes de inventar estilos.

| Componente | Uso |
|---|---|
| `slot-picker.tsx` | Calendario mensual + horarios libres de una `Availability` (wizard y modales de reprogramar) |
| `appointment-dialogs.tsx` | `ConfirmDialog`, `RescheduleDialog` (con campo "Motivo (opcional)", D027), `ErrorMessage` (compartidos por admin y Mis turnos) |
| `modal.tsx`, `mobile-menu.tsx` | `<dialog>` nativo; bottom sheet en mobile / drawer |
| `status-badge.tsx` | Etiqueta de estado del turno (D021) |
| `booking-summary.tsx` | Tarjeta de resumen label/valor |
| `site-header.tsx`, `auth-nav.tsx`, `site-footer.tsx`, `whatsapp-fab.tsx` | Estructura común (`AuthNav` es server y va en Suspense) |
| `photo-carousel.tsx`, `reveal.tsx`, `skeleton.tsx`, `icons.tsx` | Home, animaciones de entrada, skeletons, íconos de marca |
| `email-template.tsx` | Única plantilla de React Email |

## Configuración (`src/config`)

- `booking.ts` → `bookingConfig`: `timeZone`, `openingHours`, `slotIntervalMinutes`,
  `maxMonthsAhead`, `paymentHoldMinutes`, `clientChangeLimitHours` (reglas D002–D004, D011).
- `site.ts` → `siteConfig` (nombre, Instagram, WhatsApp), `instagramUrl`, `whatsappUrl`.

## Modelo de datos (`prisma/schema.prisma`)

Fuente de verdad: el schema. Migraciones en `prisma/migrations` (init + RLS activado sin políticas).

- **User**: `clerkId?` (null en shadow accounts hasta vincular), `email` único, `role` USER/ADMIN.
- **Service**: `price` Decimal(10,2), `duration` en minutos, `isActive` (dar de baja no borra).
- **Appointment**: `date`, `endDate` (= date + duración al reservar), `status`, `reservedUntil?`
  (solo `PENDING_PAYMENT`), `payments[]`.
- **Payment**: `method` IN_STORE/MERCADO_PAGO, `status`, `amount` congelado, `currency`, `paidAt`,
  datos de MP (`mpPreferenceId`, `mpInitPoint`, `expiresAt`, `mpPaymentId`, `mpStatus`,
  `mpStatusDetail`, `mpPaymentTypeId`, `mpPaymentMethodId`, `mpMerchantOrderId`, `mpPayment` JSON),
  `refundedAmount`, `refundedAt`.
- **WebhookEvent**: `provider` (MERCADO_PAGO/CLERK), `externalId`, `type`, `action`, `resourceId`,
  `payload`, `status` RECEIVED/PROCESSED/IGNORED/FAILED, `error`. Único `[provider, externalId]`.
- **BlockedSchedule**: `startDate`, `endDate`, `reason?`.

### Estados del turno

| Estado | ¿Ocupa el horario? | Cómo se llega |
|---|---|---|
| `PENDING_PAYMENT` | Sí, mientras `reservedUntil` > ahora | Reserva con Mercado Pago |
| `PENDING` | Sí | Reserva con pago en el local |
| `CONFIRMED` | Sí | Pago de MP aprobado |
| `RESCHEDULED` | Sí (en su nueva fecha) | Admin o cliente reprograma |
| `COMPLETED` | Sí | Admin marca realizado |
| `CANCELLED` | No | Admin o cliente cancela |
| `EXPIRED` | No | Venció `reservedUntil` sin pago: lo persiste el barrido de D026 (o un webhook `cancelled` / pago tardío sin horario); entre barridos `effectiveStatus` ya lo muestra así |

### Mapeo Mercado Pago → `Payment.status` (`STATUS_MAP` en `mercadopago-payments.ts`)

| `mpStatus` | `Payment.status` | Efecto en el turno |
|---|---|---|
| `pending`, `authorized` | `PENDING` | Sigue `PENDING_PAYMENT` |
| `in_process`, `in_mediation` | `IN_PROCESS` | Sigue `PENDING_PAYMENT` |
| `approved` | `PAID` | `CONFIRMED` (o `EXPIRED` si el horario ya se ocupó, D015) |
| `rejected` | `REJECTED` | Sigue `PENDING_PAYMENT` (puede reintentar) |
| `cancelled` | `CANCELLED` | `EXPIRED` si venció la reserva |
| `refunded` | `REFUNDED` | Se completan `refundedAmount` / `refundedAt` |
| `charged_back` | `CHARGED_BACK` | Contracargo: revisar a mano |

Pagos `IN_STORE`: solo `PENDING` y `PAID`.

## Convenciones

- **Idioma:** textos de UI y comentarios en español rioplatense ("Reservá", "Elegí").
- **Next 16:** leer `node_modules/next/dist/docs/` antes de usar APIs de Next. Con Cache Components,
  la carga de datos de una página va en un componente async hijo dentro de `<Suspense>`.
- **Server vs. cliente:** las libs del servidor importan `server-only`. A Client Components solo
  llegan strings/números: los `Decimal` se convierten con `.toNumber()` / `formatPrice()` y las fechas
  se mandan ya formateadas o como ISO.
- **Fechas:** todo cálculo de calendario pasa por `src/lib/dates.ts`. Los días son `DateKey` en la
  zona del local; los instantes se guardan en UTC. Nunca usar la zona del navegador.
- **Disponibilidad:** `getAvailability` recorre la ventana de reserva, arma los inicios cada
  `slotIntervalMinutes` dentro de `openingHours` y descarta los que se solapan con turnos ocupando,
  `PENDING_PAYMENT` vigentes y `BlockedSchedule`. Toda escritura que tome horario hace
  `lockSchedule(tx)` + `isSlotAvailable(...)` dentro de la transacción.
- **Cache Components y transacciones:** una transacción interactiva de Prisma
  (`prisma.$transaction(async tx => …)`) usa `crypto.randomUUID()`; si corre en el render de una
  página tiene que ir después de `await connection()` (de `next/server`) o Next la marca como error
  de prerender.
- **Emails:** siempre `after(() => notifyX(...))`; la acción no espera ni falla por el email. El
  modo de envío (`EMAIL_MODE`) se decide solo en `sendEmail` (D029): en desarrollo, por defecto, no
  se envía nada y el HTML queda en `.emails/`.
- **Webhooks:** verificar la firma (401 si es inválida), registrar en `WebhookEvent` para
  idempotencia (si ya está `PROCESSED`/`IGNORED` → 200 sin reprocesar), responder 500 si falla el
  procesamiento para que el proveedor reintente. Mercado Pago: consultar la API en vez de confiar en
  el cuerpo. Clerk: el cuerpo viene firmado por svix y se usa directo.
- **Probar webhooks en local:** hace falta un túnel https (cloudflared, ngrok, dev tunnels) para que
  el proveedor llegue a `localhost`; la app se navega igual por `http://localhost:3000` (por el túnel
  las Server Actions fallan: `x-forwarded-host` no coincide con `origin`).

## Variables de entorno (solo nombres)

`DATABASE_URL` (pooler de transacciones, app) · `DIRECT_URL` (pooler de sesión, CLI y seed) ·
`ADMIN_EMAIL` (seed) · `APP_URL` (back_urls, notification_url y links de emails; https para que MP
mande webhooks) · `EMAIL_FROM` · `EMAIL_MODE` (`send` / `log` / `redirect`; sin valor: `send` en
producción y `log` en el resto, D029) · `EMAIL_REDIRECT_TO` (destino único con `EMAIL_MODE=redirect`) · `RESEND_API_KEY` · `MERCADO_PAGO_ACCESS_TOKEN` ·
`MERCADO_PAGO_WEBHOOK_SECRET` · `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` · `CLERK_SECRET_KEY` ·
`CLERK_WEBHOOK_SIGNING_SECRET` (signing secret `whsec_…` del endpoint del webhook en el Dashboard de
Clerk; uno distinto por instancia Development/Production) · `CRON_SECRET` (string aleatorio propio;
Vercel lo manda como `Authorization: Bearer` al cron de `vercel.json`) ·
`NEXT_PUBLIC_CLERK_SIGN_IN_URL` / `_SIGN_UP_URL` / `_FALLBACK_REDIRECT_URL` · (sin uso:
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `MERCADO_PAGO_PUBLIC_KEY`).

## Tests

- Vitest: archivos `*.test.ts` al lado del módulo (`src/lib/dates.test.ts`,
  `src/lib/appointments.test.ts`, `src/lib/clerk-webhook.test.ts`, `src/lib/email-mode.test.ts`). Solo lógica pura: sin base de datos ni red. Importar
  `describe/it/expect` de `vitest` explícitamente.
- Lo que depende de la base o de la UI se verifica con `npm run dev` en el navegador (agente
  `tester`). E2E con Playwright: T012.
