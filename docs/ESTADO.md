# Estado del proyecto

> Foto del presente, sin historial. Se reescribe entera en cada `/cierre`.
> Última actualización: 2026-12-04 (T003).

## Resumen
La web de reservas de **Pedicuría Virginia** está funcional de punta a punta: reserva con o sin
cuenta, pago en el local o con Mercado Pago Checkout Pro, webhooks de pagos y de Clerk, emails,
panel de administración y "Mis turnos". Lo pendiente son flecos de pagos (vencimientos persistidos,
pago fuera de término, reembolsos/contracargos), el motivo al reprogramar, el destino después de
iniciar sesión, los otros eventos de Clerk y algunos bugs y ajustes de UI (ver `TAREAS.md`).

## Qué funciona hoy

### Reserva (`/reservar`)
- Wizard de 4 pasos + pantalla final: servicio → fecha y hora → tus datos → confirmar.
- Calendario de hasta un mes adelante; horarios cada 30 min dentro de lun–sáb 8–17 (hora AR), sin
  solapamientos, respetando bloqueos y reservas de MP vigentes. Límites validados en el servidor.
- Paso 3: "Es mi primera vez" / "Ya reservé antes"; se saltea con sesión ("Reservando como {email}").
  Con "Ya reservé antes" un email desconocido recién da error en el paso 4.
- Pago en el local: turno `PENDING` + `Payment` IN_STORE pendiente + email.
- Mercado Pago: turno `PENDING_PAYMENT` retenido 10 min, preferencia con vencimiento, redirección al
  checkout. Si MP falla al crear la preferencia, se borran turno y pago.
- En el paso 4 "Pagar en el local" aparece primero y ambos botones tienen el mismo peso; falta el
  texto de los 10 minutos (T009).

### Pagos y retorno de Mercado Pago
- Webhook `POST /api/webhooks/mercadopago`: firma, idempotencia con `WebhookEvent`, consulta a la API,
  mapeo de estados, no pisa pagos aprobados, valida monto/moneda, reintento con 500 si falla.
- `/reservar/pago`: muestra el estado real y sincroniza si el webhook no llegó. Variantes: confirmado,
  confirmando (refresco cada 3 s, 30 s), en proceso, rechazado con reserva vigente (reintentar / otro
  medio, que cancela la reserva), vencido, pagado sin horario.
- Vencimiento de reservas: **solo en lectura** (D012). El registro queda `PENDING_PAYMENT` en la base
  salvo que llegue un webhook `cancelled` (T005).
- Pago aprobado fuera de término: confirma si hay lugar; si no, `EXPIRED` + email a admins. Sin email
  al cliente ni reembolso (T006).
- Reembolsos y contracargos se guardan (`refundedAmount`, `CHARGED_BACK`) pero no se muestran bien:
  `paymentLabel` los presenta como "Mercado Pago (pendiente)" (T007).

### Cuentas
- Shadow accounts: upsert de `User` por email + cuenta de Clerk sin contraseña (email `reserved`) en
  `after()`. Para MP se crea al iniciar el checkout.
- Webhook `POST /api/webhooks/clerk` (D025): firma svix, idempotencia con `WebhookEvent` (`svix-id`),
  `user.created` con email primario verificado vincula el `clerkId` al `User` existente o lo crea.
  Sin email verificado (shadow accounts) u otros eventos → `IGNORED`. Probado con un registro real
  vía túnel y con requests firmadas.
- `getCurrentUser` sigue vinculando por email verificado como respaldo (D007); ambos caminos usan
  `linkClerkUser`.
- `user.updated` / `user.deleted` no se procesan (T014).
- Login por código de 6 dígitos depende de la config de Clerk (ver "Config externa").
- Destino después de iniciar sesión: la página desde donde se tocó el botón, o `/dashboard` como
  respaldo; el link "Administración" puede no aparecer hasta refrescar (T015).

### Emails (Resend)
- Turno reservado/confirmado (cliente + admins, con indicación de cómo iniciar sesión), reprogramado
  (fecha anterior y nueva), cancelado (aclara que no hay reembolso automático), pago sin horario
  (solo admins). **Sin motivo al reprogramar** (T004).

### Administración (`/admin`)
- Turnos: filtros por estado y rango de fechas en la URL, tabla/tarjetas, reprogramar (modal con
  horarios libres), cancelar, marcar realizado, registrar cobro en el local. Tope de 200 filas.
- Servicios: alta, edición, baja/alta lógica.
- Bloqueos: por días u horas, con motivo, advertencia de turnos en conflicto y eliminación.

### Mis turnos (`/dashboard`)
- Próximos turnos con reprogramar/cancelar (regla de 24 hs en UI y servidor), aviso de no reembolso,
  "Completar pago" e historial.
- Bugs conocidos (T008): "Completar pago" se oculta dentro de las 24 hs y después de un intento
  rechazado; el saludo queda vacío si no hay nombre; pasadas las 24 hs los botones se reemplazan por
  un texto en primera persona ("escribime") en vez de mostrarse deshabilitados con "escribinos".

### Home, layout y estilos
- Home: hero con carrusel de fotos, "¿Qué hacemos?" (4 tratamientos fijos), contacto
  ("¿Tenés alguna duda?") con WhatsApp e Instagram. Botón flotante de WhatsApp.
- Header sticky crema con navegación responsive (drawer en mobile), link "Administración" para ADMIN.
- Identidad visual según D018–D021; solo modo claro.

## Tests y calidad
- Vitest: 28 tests de lógica pura (`dates`, `appointments`, `clerk-webhook`) pasando.
- `npm run lint`: 0 errores, 1 warning existente (`highlights` sin usar en `src/app/page.tsx`).
- `npm run build`: compila y pasa el type-check, pero la CLI de Next 16.4.2 a veces corta con
  `SecurityFatalError` (aviso de vulnerabilidad); reintentar termina con código 0 (T013).
- No hay tests de integración/E2E (T012). Sin probar en el webhook de Clerk: falta de secreto → 500 y
  error de procesamiento → `FAILED` + 500.

## Deuda técnica
- Libs de Supabase (`src/lib/supabase/*`) y dependencia sin uso; `formatEmailDateTime` sin uso; SVGs
  de create-next-app en `public/`; README por defecto; sin `.env.example`; TODO viejo en
  `src/config/site.ts` (T010).
- `mercadopago.ts`, `resend.ts` y `email.ts` no importan `server-only`.
- El handle de Instagram en `site.ts` podría ser un valor de ejemplo: confirmar con el dueño.

## Config externa necesaria
- **Clerk:**
  - Activar "Email verification code" como forma de inicio de sesión.
  - Webhook: en el Dashboard (Configure → Webhooks) un endpoint a `https://<dominio>/api/webhooks/clerk`
    suscripto a `user.created`; su "Signing Secret" va en `CLERK_WEBHOOK_SIGNING_SECRET`. Development
    ya está configurado (con túnel); **falta el endpoint de Production** (otro secreto, cargarlo en el
    hosting).
- **Mercado Pago:** `MERCADO_PAGO_WEBHOOK_SECRET` y webhook apuntando a `/api/webhooks/mercadopago`.
- **`APP_URL` https:** sin https MP no recibe `notification_url` ni `auto_return` (en local la
  confirmación llega por la sincronización de `/reservar/pago`).
- **Resend:** dominio verificado para `EMAIL_FROM`.
- **Túneles en local:** sirven para recibir webhooks; la app se navega por `http://localhost:3000`
  (por el túnel las Server Actions fallan por `x-forwarded-host` ≠ `origin`).
