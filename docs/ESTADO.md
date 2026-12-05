# Estado del proyecto

> Foto del presente, sin historial. Se reescribe entera en cada `/cierre`.
> Última actualización: 2026-12-05 (T018).

## Resumen
La web de reservas de **Pedicuría Virginia** está funcional de punta a punta: reserva con o sin
cuenta, pago en el local o con Mercado Pago Checkout Pro, webhooks de pagos y de Clerk, vencimiento
persistido de las reservas de MP, emails (con motivo opcional al reprogramar y modo de envío por
entorno), panel de administración y "Mis turnos". Lo pendiente son flecos de pagos (pago fuera de
término, reembolsos/contracargos, pagos diferidos de MP), el destino después de iniciar sesión, los
otros eventos de Clerk, algunos bugs y ajustes de UI, un error de prerender en `/` (T019) y el
cliente de Resend diferido (T020) (ver `TAREAS.md`).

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
- Paso 4 (D028): "Pagar ahora con Mercado Pago" primero como opción principal (tarjeta eucalipto),
  aviso de la retención de 10 minutos debajo y "Pagar en el local" segundo (tarjeta blanca).
- Pantalla final (pago en el local): "Te enviamos los detalles a {email}" siempre; sin sesión,
  además, cómo iniciar sesión con ese email.
- Al reservar con un email que ya tiene `User`, se reusa ese usuario con su nombre guardado (el
  nombre cargado en el paso 3 no lo pisa).

### Pagos y retorno de Mercado Pago
- Webhook `POST /api/webhooks/mercadopago`: firma, idempotencia con `WebhookEvent`, consulta a la API,
  mapeo de estados, no pisa pagos aprobados, valida monto/moneda, reintento con 500 si falla.
- `/reservar/pago`: muestra el estado real y sincroniza si el webhook no llegó. Variantes: confirmado,
  confirmando (refresco cada 3 s, 30 s), en proceso, rechazado con reserva vigente (reintentar / otro
  medio, que cancela la reserva), vencido, pagado sin horario.
- **Vencimiento persistido (D026):** un `PENDING_PAYMENT` vencido pasa a `EXPIRED` y su `Payment` MP
  `PENDING` a `CANCELLED` (`IN_PROCESS` y `REJECTED` no se tocan). Se barre al reservar, al cargar
  `/admin`, `/dashboard` y `/reservar/pago`, y con un cron diario de Vercel
  (`/api/cron/expire-reservations`, 06:00 AR). `effectiveStatus` sigue cubriendo el rato entre
  barridos. El filtro "Vencidos" del admin ya incluye los vencidos recientes.
- Limitación (T016): los pagos diferidos de MP (efectivo/ticket, `pending`) se cancelan igual al
  vencer la reserva; si se pagan, D015 los resuelve, pero la página de retorno puede decir "venció".
- Pago aprobado fuera de término: confirma si hay lugar; si no, `EXPIRED` + email a admins. Sin email
  al cliente ni reembolso (T006).
- Reembolsos y contracargos se guardan (`refundedAmount`, `CHARGED_BACK`) pero no se muestran bien:
  `paymentLabel` los presenta como "Mercado Pago (pendiente)" (T007).

### Cuentas
- Shadow accounts: upsert de `User` por email + cuenta de Clerk sin contraseña (email `reserved`) en
  `after()`. Para MP se crea al iniciar el checkout.
- Webhook `POST /api/webhooks/clerk` (D025): firma svix, idempotencia con `WebhookEvent` (`svix-id`),
  `user.created` con email primario verificado vincula el `clerkId` al `User` existente o lo crea.
  Sin email verificado (shadow accounts) u otros eventos → `IGNORED`.
- `getCurrentUser` sigue vinculando por email verificado como respaldo (D007); ambos caminos usan
  `linkClerkUser`.
- `user.updated` / `user.deleted` no se procesan (T014).
- Login por código de 6 dígitos depende de la config de Clerk (ver "Config externa").
- Destino después de iniciar sesión: la página desde donde se tocó el botón, o `/dashboard` como
  respaldo; el link "Administración" puede no aparecer hasta refrescar (T015).

### Emails (Resend)
- Turno reservado/confirmado (cliente + admins, con indicación de cómo iniciar sesión), reprogramado
  (fecha anterior y nueva), cancelado (aclara que no hay reembolso automático), pago sin horario
  (solo admins). Un envío por destinatario.
- Motivo opcional al reprogramar (D027): si se cargó, sale como nota "Motivo: …" en el email al
  cliente y, si reprogramó el cliente, en el de los admins. Validado en el servidor (máx. 300
  caracteres, espacios colapsados). No se guarda en la base ni se ve en el panel (T017).
- **Modo de envío por entorno (D029)**, evaluado solo en `sendEmail`:
  - `send`: envía por Resend. Es el default con `NODE_ENV=production`.
  - `log`: no envía; loguea `[email:log]` con destinatario y asunto y guarda el HTML en `.emails/`
    (un archivo por destinatario). Es el default en desarrollo y tests. En local, `.env.local` lo
    tiene explícito (`EMAIL_MODE=log`).
  - `redirect`: envía todo a `EMAIL_REDIRECT_TO` con `[para: original]` en el asunto y loguea
    `[email:redirect]`.
  - Config inválida (valor desconocido, `redirect` sin destino válido) → error en cada envío, que se
    loguea; no sale ningún email ni se rompe la acción.
- En desarrollo el admin de prueba es `prueba+clerk_test@example.com`: con `send` o sin redirigir,
  Resend lo rechaza; con `log`/`redirect` no molesta.
- `resend.ts` exige `RESEND_API_KEY` al importarse aunque el modo sea `log` (T020).

### Administración (`/admin`)
- Turnos: filtros por estado y rango de fechas en la URL, tabla/tarjetas, reprogramar (modal con
  horarios libres y "Motivo (opcional)"), cancelar, marcar realizado, registrar cobro en el local.
  Tope de 200 filas.
- Servicios: alta, edición, baja/alta lógica.
- Bloqueos: por días u horas, con motivo, advertencia de turnos en conflicto y eliminación.

### Mis turnos (`/dashboard`)
- Próximos turnos con reprogramar (con "Motivo (opcional)") y cancelar (regla de 24 hs en UI y
  servidor), aviso de no reembolso, "Completar pago" e historial.
- Bugs conocidos (T008): "Completar pago" se oculta dentro de las 24 hs y después de un intento
  rechazado; el saludo queda vacío si no hay nombre; pasadas las 24 hs los botones se reemplazan por
  un texto en primera persona ("escribime") en vez de mostrarse deshabilitados con "escribinos".

### Home, layout y estilos
- Home: hero con carrusel de fotos, "¿Qué hacemos?" (4 tratamientos fijos), contacto
  ("¿Tenés alguna duda?") con WhatsApp e Instagram. Botón flotante de WhatsApp.
- Header sticky crema con navegación responsive (drawer en mobile), link "Administración" para ADMIN.
- Identidad visual según D018–D021; solo modo claro.

## Tests y calidad
- Vitest: 64 tests de lógica pura (`dates`, `appointments`, `clerk-webhook`, `email-mode`) pasando.
- `npm run lint`: 0 errores, 1 warning existente (`highlights` sin usar en `src/app/page.tsx`).
- `npm run build`: compila y pasa el type-check, pero la CLI de Next 16.4.2 a veces corta con
  `SecurityFatalError` (aviso de vulnerabilidad que recomienda `next upgrade`); reintentar termina con
  código 0 (T013).
- No hay tests de integración/E2E (T012). Sin probar en ejecución: el barrido de D026 al reservar y
  en `/admin`/`/dashboard` (sí probado con el cron y `/reservar/pago`), el pago aprobado tardío sobre
  un turno ya barrido (verificado por código), y en el webhook de Clerk la falta de secreto → 500 y
  el error de procesamiento → `FAILED` + 500. El email con motivo (T004) se probó renderizando el
  HTML, sin envío real. La pantalla final de T009 con sesión iniciada se verificó solo por código.
  El modo `send` por defecto en producción (D029) está cubierto solo por tests unitarios; `log` y
  `redirect` se probaron con reservas reales en desarrollo (redirect contra `delivered@resend.dev`,
  sin mirar la bandeja de Resend).
- `npm run dev` muestra un error "blocking-prerender-crypto" (`crypto.getRandomValues()`) al
  prerenderizar `/`; sin investigar (T019).

## Deuda técnica
- Libs de Supabase (`src/lib/supabase/*`) y dependencia sin uso; `formatEmailDateTime` sin uso; SVGs
  de create-next-app en `public/`; `README.md` vacío; sin `.env.example`; TODO viejo en
  `src/config/site.ts` (T010).
- `mercadopago.ts` y `resend.ts` no importan `server-only` (`resend.ts` en T020).
- El handle de Instagram en `site.ts` podría ser un valor de ejemplo: confirmar con el dueño.
- Cada carga de `/admin`, `/dashboard` y `/reservar/pago` toma el advisory lock global para el
  barrido (D026); aceptable con el volumen actual.

## Config externa necesaria
- **Clerk:**
  - Activar "Email verification code" como forma de inicio de sesión.
  - Webhook: en el Dashboard (Configure → Webhooks) un endpoint a `https://<dominio>/api/webhooks/clerk`
    suscripto a `user.created`; su "Signing Secret" va en `CLERK_WEBHOOK_SIGNING_SECRET`. Configurado
    en Development (con túnel) y en Production (secreto cargado en Vercel).
  - En Development quedaron cuentas de prueba de `delivered@resend.dev` y
    `delivered+t018@resend.dev` (borrables desde el Dashboard).
- **Mercado Pago:** `MERCADO_PAGO_WEBHOOK_SECRET` y webhook apuntando a `/api/webhooks/mercadopago`.
- **Vercel cron:** `CRON_SECRET` (string aleatorio) en las variables del proyecto (Production) y
  redeploy; después aparece en Settings → Cron Jobs. Sin la variable el cron responde 500 (el barrido
  lazy funciona igual). En local está en `.env.local`.
- **Vercel emails (D029):** Production no necesita `EMAIL_MODE` (envía por defecto). Si se usan
  deploys Preview, cargar ahí `EMAIL_MODE=log` o `redirect` (+ `EMAIL_REDIRECT_TO`): corren con
  `NODE_ENV=production` y si no, envían emails reales.
- **`APP_URL` https:** sin https MP no recibe `notification_url` ni `auto_return` (en local la
  confirmación llega por la sincronización de `/reservar/pago`).
- **Resend:** dominio verificado para `EMAIL_FROM`.
- **Túneles en local:** sirven para recibir webhooks; la app se navega por `http://localhost:3000`
  (por el túnel las Server Actions fallan por `x-forwarded-host` ≠ `origin`).
