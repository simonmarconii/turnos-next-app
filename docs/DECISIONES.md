# Decisiones

Registro de decisiones de diseño, producto y proceso. Cada entrada tiene **Decisión**, **Motivo**,
**Alternativas descartadas** y **Fecha**.

Reglas:
- **Las decisiones no se contradicen.** Antes de implementar algo que choque con una decisión, se
  señala y se decide de nuevo con el usuario.
- Para cambiar una decisión se agrega una entrada nueva con "Reemplaza a DXXX", y la vieja se marca
  `(reemplazada por DYYY)` en su título. No se borran entradas.
- IDs `D` + 3 dígitos, correlativos y únicos.
- Las decisiones anteriores a 2026-12-04 se migraron de la especificación original
  (`documentacion_proyecto.md`, ya eliminada) y del código; su fecha es la de la migración.

---

## Producto y reglas de negocio

### D001 — Local de una sola profesional: los turnos activos nunca se solapan
- **Decisión:** se atiende un turno a la vez. Al reservar o reprogramar se toma un advisory lock de
  Postgres (`lockSchedule`) y se vuelve a verificar el horario (`isSlotAvailable`) dentro de la
  transacción. Un turno `[inicio, fin)` choca con otro si `inicio < otro.endDate` y `fin > otro.date`.
- **Motivo:** Pedicuría Virginia es atendida por una sola persona; el lock evita que dos clientes
  tomen el mismo horario al mismo tiempo.
- **Alternativas descartadas:** constraint de exclusión en la base (más difícil de mantener con
  Prisma); verificar solo en el cliente (no evita carreras).
- **Fecha:** 2026-12-04

### D002 — Horario de atención y armado de turnos
- **Decisión:** lunes a sábados de 8:00 a 17:00, domingos cerrado, en hora de Argentina
  (`America/Argentina/Buenos_Aires`). Los turnos empiezan cada 30 minutos y tienen que terminar a las
  17:00 como máximo (uno de 60 min puede empezar 16:00, no 16:30). Todo vive en
  `src/config/booking.ts`.
- **Motivo:** horario real del local; centralizarlo permite cambiarlo en un solo lugar.
- **Alternativas descartadas:** horarios configurables desde el panel admin (no hace falta por ahora).
- **Fecha:** 2026-12-04

### D003 — Anticipación máxima de un mes
- **Decisión:** se reserva desde hoy hasta la misma fecha del mes siguiente inclusive (17/10 → 17/11).
  Si el día no existe se usa el último del mes. Se valida también en el servidor.
- **Motivo:** evitar agendas demasiado lejanas que después se cancelan.
- **Alternativas descartadas:** ventana fija en días (ej. 30), sin límite.
- **Fecha:** 2026-12-04

### D004 — El cliente reprograma o cancela hasta 24 hs antes; el admin sin límite
- **Decisión:** pasado ese plazo, solo por WhatsApp. Se valida en la UI y en las Server Actions
  (`isWithinChangeLimit`). El admin no tiene este límite.
- **Motivo:** darle margen al local para reocupar el horario.
- **Alternativas descartadas:** sin límite; penalidad económica.
- **Fecha:** 2026-12-04

### D005 — La app no devuelve dinero
- **Decisión:** cancelar un turno pagado con Mercado Pago no genera reembolso automático; se arregla
  por fuera con el local (WhatsApp). La confirmación de cancelación lo aclara.
- **Motivo:** simplicidad y control del dueño sobre los reembolsos.
- **Alternativas descartadas:** reembolso automático vía API de Mercado Pago.
- **Fecha:** 2026-12-04

### D006 — Reserva con o sin cuenta ("shadow accounts")
- **Decisión:** el paso 3 del wizard ofrece "Es mi primera vez" (email, nombre, apellido, teléfono) o
  "Ya reservé antes" (solo email); con sesión iniciada se saltea. Se hace upsert del `User` por email
  y, en `after()`, se crea (o busca) una cuenta de Clerk **sin contraseña** con el email en estado
  `reserved`, guardando `User.clerkId`. Si Clerk falla, la reserva no se ve afectada. El cliente entra
  con el código de 6 dígitos que manda Clerk (requiere "Email verification code" activado en Clerk).
- **Motivo:** que reservar no exija registrarse, pero que después pueda ver sus turnos.
- **Alternativas descartadas:** registro obligatorio; reservas anónimas sin cuenta asociada.
- **Fecha:** 2026-12-04

### D007 — Vinculación de cuentas de Clerk por email verificado en `getCurrentUser`
- **Decisión:** si una sesión de Clerk no tiene `User` con ese `clerkId`, `getCurrentUser`
  (`src/lib/auth.ts`) lo vincula por el email primario **verificado** (upsert). Desde T003 el
  webhook `user.created` hace la misma vinculación y esto queda como respaldo (ver D025).
- **Motivo:** funciona sin depender de webhooks y cubre a quien se registra sin haber reservado.
- **Alternativas descartadas:** vincular por email sin verificar (permitiría apropiarse de turnos
  ajenos).
- **Fecha:** 2026-12-04

### D025 — Webhook de Clerk `user.created` complementa a D007
- **Decisión:** `POST /api/webhooks/clerk` verifica la firma svix (`verifyWebhook` de
  `@clerk/nextjs/webhooks` con `CLERK_WEBHOOK_SIGNING_SECRET`), registra el evento en `WebhookEvent`
  (provider `CLERK`, `externalId` = `svix-id`) y, con `user.created`, vincula por email primario
  **verificado** con `linkClerkUser` (`src/lib/clerk-users.ts`), la misma función que usa
  `getCurrentUser`. Si ya hay un `User` con ese `clerkId` no hace nada; si el email existe le pone el
  `clerkId` (reemplazando uno anterior, p. ej. cuenta de Clerk borrada y recreada); si no, lo crea.
  Sin email verificado (shadow accounts de D006, email `reserved`) el evento queda `IGNORED`: esas
  cuentas las vincula `ensureClerkAccount`. Otros tipos de evento: `IGNORED`. Error → `FAILED` + 500
  para que svix reintente. `getCurrentUser` se mantiene como respaldo si el webhook no llegó.
- **Motivo:** vincular apenas se crea la cuenta, sin esperar a la primera request con sesión, y con
  una sola regla de vinculación para los dos caminos.
- **Alternativas descartadas:** reemplazar la vinculación de `getCurrentUser` por el webhook (si el
  webhook se demora o falla, el usuario no vería sus turnos); instalar `svix` aparte (Clerk ya trae
  la verificación).
- **Fecha:** 2026-12-04

### D008 — Un solo local, nombre y contactos en configuración
- **Decisión:** el local es "Pedicuría Virginia"; Instagram y WhatsApp viven en `src/config/site.ts`.
  Los servicios con precio los carga el admin en la base; la sección "¿Qué hacemos?" del home es
  contenido fijo e independiente.
- **Motivo:** cambiar datos de contacto sin tocar componentes.
- **Alternativas descartadas:** tabla de configuración editable desde el admin.
- **Fecha:** 2026-12-04

## Pagos (Mercado Pago Checkout Pro y en el local)

### D009 — El estado del cobro vive en `Payment` (1:N con `Appointment`)
- **Decisión:** un turno puede tener varios intentos de cobro. `Payment.amount` congela el precio al
  reservar. Los montos son `Decimal(10,2)` y se convierten a string/number en el servidor antes de
  llegar a Client Components. `Payment.status` es una versión simplificada; el estado exacto de MP
  queda en `mpStatus` (mapeo en `STATUS_MAP`, ver MAPA.md).
- **Motivo:** permite reintentos y pasar de MP a pago en el local sin perder historial; evita errores
  de redondeo de `Float`.
- **Alternativas descartadas:** `paymentMethod`/`paymentStatus` en `Appointment`; montos `Float`.
- **Fecha:** 2026-12-04

### D010 — Un `Payment` de MP = una preferencia; `external_reference = Payment.id`
- **Decisión:** al pagar con MP se crea en transacción el turno `PENDING_PAYMENT` + `Payment`, y
  **fuera** de la transacción la preferencia (con `expires`, `expiration_date_to = expiresAt`,
  idempotency key = `Payment.id`). Si crear la preferencia falla, se **borran** turno y pago.
- **Motivo:** no tener una llamada de red dentro de una transacción larga; el `external_reference`
  ubica el pago sin depender de otros datos.
- **Alternativas descartadas:** crear la preferencia dentro de la transacción; dejar el turno
  cancelado/expirado ante el error (ensuciaba el listado admin).
- **Fecha:** 2026-12-04

### D011 — Retención del horario: 10 minutos
- **Decisión:** `reservedUntil = creación + 10 min` y coincide con `Payment.expiresAt` y con el
  vencimiento de la preferencia, para que MP no acepte pagos de un horario ya liberado.
- **Motivo:** equilibrio entre dar tiempo a pagar y no bloquear la agenda.
- **Alternativas descartadas:** 30 min; sin retención (el horario se podía perder mientras se pagaba).
- **Fecha:** 2026-12-04

### D012 — Vencimiento "lazy" en lectura (por ahora) (reemplazada por D026)
- **Decisión:** un `PENDING_PAYMENT` con `reservedUntil` vencido se considera libre en la
  disponibilidad y se muestra como `EXPIRED` (`effectiveStatus`), aunque el registro no se actualice.
  El registro solo pasa a `EXPIRED` cuando llega del webhook un `cancelled` o un pago tardío sin
  horario. Persistir el vencimiento queda en T005.
- **Motivo:** no requiere cron y el comportamiento visible es correcto.
- **Alternativas descartadas (por ahora):** cron de Vercel; actualización lazy con escritura.
- **Fecha:** 2026-12-04

### D026 — Vencimiento persistido: barrido lazy + cron diario (reemplaza a D012)
- **Decisión:** un `PENDING_PAYMENT` con `reservedUntil` vencido (o null) pasa a `EXPIRED` en la base,
  con `reservedUntil: null`, y su `Payment` de Mercado Pago en `PENDING` pasa a `CANCELLED`. Los
  `Payment` `IN_PROCESS` (todavía se pueden acreditar) y `REJECTED` no se tocan. El barrido
  (`src/lib/reservation-expiry.ts`) corre siempre con `lockSchedule`, para no competir con la
  confirmación de un pago tardío: dentro de la transacción de cada reserva nueva, al cargar `/admin`,
  `/dashboard` y `/reservar/pago`, y en un cron diario de Vercel de respaldo
  (`GET /api/cron/expire-reservations`, `vercel.json`, protegido con `CRON_SECRET`). `effectiveStatus`
  y el filtro de `reservedUntil` en la disponibilidad se mantienen como red de seguridad entre
  barridos. Un pago aprobado tardío sigue como en D015 (la sincronización acepta turnos `EXPIRED` y
  pasa el `Payment` de `CANCELLED` a `PAID`). Limitaciones conocidas: los pagos diferidos de MP
  (efectivo/ticket, `pending`) se cancelan igual al vencer (T016), y cada carga de esas páginas toma
  el lock global (aceptable con el volumen de un local).
- **Motivo:** que la base refleje el estado real (filtro "Vencidos" del admin, consultas, reportes)
  sin depender de que llegue un webhook `cancelled`. El plan Hobby de Vercel solo permite crons
  diarios, así que el barrido lazy cubre lo inmediato y el cron limpia lo que nadie miró.
- **Alternativas descartadas:** solo cron (diario en Hobby: el registro quedaría desactualizado
  casi un día); cron cada pocos minutos (requiere Vercel Pro o un servicio externo); solo lazy (filas
  vencidas sin tocar si nadie entra a la app).
- **Fecha:** 2026-12-04

### D013 — El webhook es la fuente de verdad; la `back_url` solo informa (y sincroniza)
- **Decisión:** `POST /api/webhooks/mercadopago` valida `x-signature`, registra el evento en
  `WebhookEvent` (idempotencia por `[provider, externalId]`), siempre consulta `GET /v1/payments/{id}`
  y procesa antes de responder (si falla: `FAILED` + 500 para que MP reintente). `/reservar/pago`
  muestra el estado de la base y, si el pago todavía no se sincronizó y la URL trae `payment_id`,
  llama a la misma lógica (`syncMercadoPagoPayment`) para confirmar sin esperar al webhook. Nunca se
  confía en los parámetros de la URL ni en el cuerpo de la notificación.
- **Motivo:** los parámetros se pueden manipular y el cliente puede no volver; la sincronización
  directa evita esperas (y sirve en localhost, donde no llegan webhooks).
- **Alternativas descartadas:** confirmar el turno con los parámetros de la `back_url`.
- **Fecha:** 2026-12-04

### D014 — No pisar un pago aprobado y validar monto/moneda
- **Decisión:** una notificación tardía de otro intento no sobrescribe un `Payment` ya `PAID`. Si el
  monto pagado es menor o la moneda distinta, el evento queda `FAILED` y se responde 200 (no tiene
  sentido que MP reintente).
- **Motivo:** las notificaciones llegan desordenadas; protegerse de pagos manipulados.
- **Alternativas descartadas:** procesar en orden de llegada sin chequeos.
- **Fecha:** 2026-12-04

### D015 — Pago aprobado fuera de término
- **Decisión:** si llega un pago aprobado con la reserva vencida, se confirma el turno si el horario
  sigue libre; si no, el turno pasa a `EXPIRED` y se avisa a los admins (`notifyPaidWithoutSlot`), y
  la página de retorno pide escribir por WhatsApp. Avisar al cliente por email y definir el
  reembolso queda en T006.
- **Motivo:** no perder un pago real ni pisar a otro cliente.
- **Alternativas descartadas:** rechazar siempre (reembolso obligatorio aunque haya lugar).
- **Fecha:** 2026-12-04

### D016 — Pago en el local
- **Decisión:** reservar con "Pagar en el local" crea el turno `PENDING` y un `Payment` `IN_STORE`
  `PENDING`; el admin lo pasa a `PAID` con "Registrar cobro" (se completa `paidAt`). El email de turno
  reservado se envía al reservar; para MP, cuando se confirma el pago.
- **Motivo:** el cobro en efectivo lo registra quien cobra.
- **Alternativas descartadas:** marcar como pagado al completar el turno automáticamente.
- **Fecha:** 2026-12-04

## Notificaciones

### D017 — Emails con Resend y una única plantilla de React Email
- **Decisión:** turno reservado/confirmado, reprogramado y cancelado (por cliente o admin), con copia
  a los admins. Todos usan `src/components/email-template.tsx`; textos y destinatarios en
  `src/lib/notifications.ts`. Se envían siempre en `after()` y nunca rompen la acción que los dispara.
- **Motivo:** una sola plantilla mantiene la identidad visual; `after()` no demora la respuesta.
- **Alternativas descartadas:** una plantilla por tipo de email; enviar dentro de la acción.
- **Fecha:** 2026-12-04

### D027 — Motivo opcional al reprogramar, solo en el email
- **Decisión:** el modal de reprogramar (admin y cliente) tiene un campo opcional "Motivo". Se
  valida en el servidor con `parseRescheduleReason` (`src/lib/appointments.ts`): se recorta y se
  colapsan espacios y saltos de línea, vacío = sin motivo, máximo 300 caracteres
  (`RESCHEDULE_REASON_MAX_LENGTH`). Viaja a `notifyRescheduled` y aparece como nota "Motivo: …" en el
  email al cliente y, si reprograma el cliente, en el de los admins (plantilla única de D017). **No se
  guarda en la base.**
- **Motivo:** cubre la necesidad (explicar el cambio a la otra parte) sin migración ni cambios en el
  panel.
- **Alternativas descartadas:** guardar el motivo en `Appointment` y mostrarlo en el panel (queda
  como T017); motivo obligatorio.
- **Fecha:** 2026-12-05

### D029 — Modo de envío de emails por entorno
- **Decisión:** `EMAIL_MODE` se evalúa solo en `sendEmail` (`src/lib/email.ts`), con la lógica pura
  en `src/lib/email-mode.ts`: `send` envía por Resend; `log` no envía, loguea destinatario y asunto
  (`[email:log]`) y guarda el HTML renderizado en `.emails/` (gitignoreado; un archivo por
  destinatario, `AAAAMMDD-HHmmss-mmm-asunto--destinatario.html`); `redirect` envía todo a
  `EMAIL_REDIRECT_TO` con `[para: original] ` delante del asunto (`[email:redirect]` en el log). Sin
  la variable: `send` si `NODE_ENV === "production"`, `log` en el resto. Un valor desconocido o
  `redirect` sin un `EMAIL_REDIRECT_TO` válido tiran un error claro (que `notifications.ts` atrapa y
  loguea): no se envía nada.
- **Motivo:** las pruebas en desarrollo mandaban emails reales y las direcciones ficticias rebotaban
  (reputación del dominio, cupo de Resend); el aviso a admins fallaba en cada reserva por el admin de
  prueba en `example.com`.
- **Alternativas descartadas:** caer en `log` en silencio ante una config inválida (oculta el
  error); decidir el default con `VERCEL_ENV` (los deploys Preview corren con `NODE_ENV=production`
  y envían por defecto: si se usan, cargar `EMAIL_MODE` en ese entorno); evaluar el modo en
  `notifications.ts`.
- **Fecha:** 2026-12-05

## Identidad visual y UI

### D018 — Identidad visual: higiene, calidez y elegancia
- **Decisión:** paleta definida como tokens en `src/app/globals.css` (`@theme`):
  crema `#F4EBDF` (fondo), blanco (superficie), salvia claro `#E2ECE6`, eucalipto `#4F6F63`
  (primario) / `#3F5A50` (hover), champagne `#B8976A` (acento, poco uso), carbón `#2F2A26` (texto),
  topo `#6B625B` (secundario), arena `#E0D3C2` (bordes), terracota `#B5543C` (error/peligro).
  Tipografías con `next/font/google`: Quicksand (títulos) y Nunito (cuerpo). Botones píldora
  (`rounded-full`), tarjetas redondeadas con borde arena y sombra suave, foco visible eucalipto.
  Mobile-first; `max-w-5xl` en home/admin y `max-w-2xl` en wizard/Mis turnos. Clases reutilizables
  en `src/components/ui.ts`.
- **Motivo:** el verde transmite limpieza sin el frío "de hospital"; crema y arena dan calidez.
- **Alternativas descartadas:** celeste/blanco clínico; Geist (tipografía por defecto).
- **Fecha:** 2026-12-04

### D019 — Ajustes de la identidad respecto de la spec original
- **Decisión:** tamaño base 17 px (`html { font-size: 106.25% }`), tarjetas `rounded-3xl`, inputs
  `rounded-2xl` con borde de 2 px, header crema translúcido y sticky de 72 px, hero en dos columnas
  con carrusel de fotos, título de contacto "¿Tenés alguna duda?" y botón flotante de WhatsApp.
- **Motivo:** cambios hechos en el rediseño de UI/UX (commit `6fc70c2`) para mejorar legibilidad
  (público mayor) y calidez. El código actual es la referencia.
- **Alternativas descartadas:** 16 px y header blanco de 64 px de la spec original.
- **Fecha:** 2026-12-04

### D020 — Solo modo claro por ahora
- **Decisión:** la primera versión no tiene modo oscuro (ver T011).
- **Motivo:** la identidad depende del fondo crema.
- **Alternativas descartadas:** seguir el tema del sistema operativo.
- **Fecha:** 2026-12-04

### D021 — Etiquetas de estado del turno
- **Decisión:** chips redondeados (`src/components/status-badge.tsx`): `PENDING_PAYMENT` "Esperando
  pago" (ámbar), `PENDING` "Reservado" (salvia), `CONFIRMED` "Confirmado" (verde), `RESCHEDULED`
  "Reprogramado" (azul suave), `COMPLETED` "Realizado" (gris), `CANCELLED` "Cancelado" (terracota),
  `EXPIRED` "Vencido" (gris claro). Se reutilizan en Mis turnos y en el admin.
- **Motivo:** un mismo vocabulario para cliente y admin.
- **Alternativas descartadas:** mostrar el estado técnico.
- **Fecha:** 2026-12-04

### D028 — Mercado Pago es la opción de pago principal en el wizard
- **Decisión:** en el paso 4 de `/reservar`, "Pagar ahora con Mercado Pago" va primero y con estilo
  principal (tarjeta rellena eucalipto, texto blanco); debajo, el aviso "Te reservamos el horario por
  {`bookingConfig.paymentHoldMinutes`} minutos mientras completás el pago. Si no se completa, el
  horario se libera." (D011); "Pagar en el local" va segundo con estilo secundario (tarjeta blanca con
  borde). Ambas opciones siguen disponibles (D016).
- **Motivo:** el pago online asegura el cobro y confirma el turno; el aviso explica por qué el horario
  se puede perder si no se termina de pagar.
- **Alternativas descartadas:** las dos opciones con el mismo peso y el local primero (lo que había);
  sacar el pago en el local.
- **Fecha:** 2026-12-05

## Técnicas

### D022 — Stack
- **Decisión:** Next.js 16 (App Router, Turbopack, Cache Components) · React 19 · Tailwind v4 ·
  Clerk · Prisma 7 (`prisma-client` + `@prisma/adapter-pg`) sobre Supabase Postgres · Resend +
  React Email · Mercado Pago Checkout Pro · Zod. Prisma se conecta como `postgres` (RLS activado
  sin políticas: los clientes de Supabase no se usan).
- **Motivo:** stack elegido al iniciar el proyecto.
- **Alternativas descartadas:** —
- **Fecha:** 2026-12-04

### D023 — Tests: Vitest para lógica pura; lint + build + navegador para el resto
- **Decisión:** Vitest (`npm test`) con tests `src/**/*.test.ts` junto al módulo, sin base de datos
  ni red (`server-only` se reemplaza por un stub). Los flujos de UI se verifican con `npm run dev` en
  el navegador. E2E con Playwright queda en T012.
- **Motivo:** cubrir rápido la lógica crítica (fechas, reglas de turnos) sin infraestructura de test
  de base de datos.
- **Alternativas descartadas:** Jest (más configuración con ESM/TS); solo verificación manual.
- **Fecha:** 2026-12-04

## Proceso de trabajo

### D024 — Documentación viva en `docs/` y flujo con skills
- **Decisión:** la especificación única se reemplaza por `TAREAS.md`, `TAREAS-archivo.md`,
  `ESTADO.md`, `MAPA.md`, `DECISIONES.md` y `sesiones/`. Flujo: `/inicio TXXX` → plan aprobado →
  implementación (hilo principal + agentes `ui-ux` y `tester`) → `/cierre` → `/confirmar TXXX`.
  Estados de tarea: `pendiente`, `hecha`, `confirmada` (solo vía `/confirmar`). Las sesiones se
  registran en `docs/sesiones/AAAA-MM-DD.md`, un archivo por día con una sección por sesión.
- **Motivo:** cada sesión de Claude arranca sin memoria; los docs le dan el contexto justo y evitan
  que una spec grande quede desactualizada.
- **Alternativas descartadas:** mantener `documentacion_proyecto.md`; un archivo por sesión con el ID
  en el nombre; nombres `DD-MM-AAAA` (no se ordenan solos).
- **Fecha:** 2026-12-04
