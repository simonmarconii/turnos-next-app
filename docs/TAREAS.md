# Tareas (backlog activo)

Reglas:
- **ID:** `T` + 3 dígitos, único y nunca reutilizado. El próximo ID es el mayor entre este archivo y
  `TAREAS-archivo.md`, más uno.
- **Estados:** `pendiente` → `hecha` → `confirmada`.
  - `hecha`: la pone `/cierre` cuando todos los criterios de aceptación se verificaron.
  - `confirmada`: **solo** la pone `/confirmar`, que además mueve la tarea a `TAREAS-archivo.md`.
    Una tarea nunca está en los dos archivos.
- Una tarea solo se puede empezar si está `pendiente` y todas sus dependencias están confirmadas.
- Las tareas nuevas que surgen en una sesión se agregan al final, en estado `pendiente`.

Formato:

```
## T000 — Título corto
- **Estado:** pendiente | hecha
- **Depende de:** — | T00X, T00Y
- **Descripción:** qué y por qué.
- **Criterios de aceptación:**
  - [ ] criterio verificable
- **Sesiones:** fechas de docs/sesiones/ donde se trabajó (las completa /cierre)
```

---

## T006 — Pago aprobado fuera de término: avisar al cliente y definir reembolso
- **Estado:** pendiente
- **Depende de:** —
- **Descripción:** cuando un pago aprobado llega sin horario disponible, mandar email al cliente.
  Avisar también a los admins si se aprueba un pago de un turno cancelado. Definir si el reembolso
  sigue siendo manual (D005) o se automatiza.
- **Criterios de aceptación:**
  - [ ] Email al cliente en el caso "pagado sin horario".
  - [ ] Email a admins por pago aprobado sobre turno cancelado.
  - [ ] Decisión sobre el reembolso registrada.
- **Sesiones:** —

## T007 — Mostrar bien reembolsos, rechazos y contracargos
- **Estado:** pendiente
- **Depende de:** —
- **Descripción:** `paymentLabel` muestra "Mercado Pago (pendiente)" para `REFUNDED`,
  `CHARGED_BACK`, `REJECTED` y `CANCELLED`. Etiquetas correctas en admin y Mis turnos, y aviso a los
  admins ante un contracargo.
- **Criterios de aceptación:**
  - [ ] Cada estado de pago tiene su etiqueta (con test en `appointments.test.ts`).
  - [ ] Email a admins cuando un pago pasa a `CHARGED_BACK`.
- **Sesiones:** —

## T008 — Bugs de Mis turnos
- **Estado:** pendiente
- **Depende de:** —
- **Descripción:** (a) "Completar pago" se oculta cuando faltan menos de 24 hs y después de un intento
  rechazado con la reserva vigente; (b) el saludo `<h1>` queda vacío si el usuario no tiene nombre;
  (c) pasadas las 24 hs, los botones deben verse deshabilitados con el texto "Faltan menos de 24 hs
  para tu turno: escribinos por WhatsApp" y el link.
- **Criterios de aceptación:**
  - [ ] "Completar pago" visible para todo `PENDING_PAYMENT` con reserva vigente.
  - [ ] Saludo con alternativa cuando no hay nombre.
  - [ ] Botones deshabilitados + texto "escribinos" + link a WhatsApp.
- **Sesiones:** —

## T010 — Limpieza de código y repo
- **Estado:** pendiente
- **Depende de:** —
- **Descripción:** borrar `src/lib/supabase/*` y `@supabase/supabase-js` si siguen sin uso,
  `formatEmailDateTime`, los SVG de create-next-app en `public/`, el TODO viejo de `site.ts` y la
  variable `highlights` sin usar de `src/app/page.tsx`; agregar `server-only` a `mercadopago.ts`,
  `resend.ts` y `email.ts`; crear `.env.example` y un README del proyecto.
- **Criterios de aceptación:**
  - [ ] Lint sin warnings; build y tests pasan.
  - [ ] `.env.example` con todas las variables de MAPA.md (sin valores).
- **Sesiones:** —

## T011 — Modo oscuro
- **Estado:** pendiente
- **Depende de:** —
- **Descripción:** para más adelante (D020). Definir paleta oscura que mantenga la identidad cálida.
- **Criterios de aceptación:**
  - [ ] Decisión de paleta registrada (reemplaza a D020).
  - [ ] Todas las pantallas legibles en modo oscuro.
- **Sesiones:** —

## T012 — Tests E2E con Playwright
- **Estado:** pendiente
- **Depende de:** T002
- **Descripción:** Playwright para los flujos principales: reserva con pago en el local, acciones del
  admin y Mis turnos (con base de datos de prueba).
- **Criterios de aceptación:**
  - [ ] `npm run test:e2e` corre los flujos contra una base de prueba.
  - [ ] Documentado en MAPA.md y usado por el agente `tester`.
- **Sesiones:** —

## T013 — Actualizar Next.js por aviso de seguridad
- **Estado:** pendiente
- **Depende de:** —
- **Descripción:** `npm run build` con Next 16.4.2 muestra un aviso de vulnerabilidad conocida.
  Revisar el advisory y actualizar Next (y `eslint-config-next`) a una versión corregida.
- **Criterios de aceptación:**
  - [ ] `npm run build` sin el aviso de seguridad.
  - [ ] Lint, tests y flujos principales siguen funcionando.
- **Sesiones:** —

## T014 — Webhooks de Clerk `user.updated` y `user.deleted`
- **Estado:** pendiente
- **Depende de:** T003
- **Descripción:** hoy el webhook de Clerk solo procesa `user.created` (D025). Con `user.updated`,
  sincronizar nombre y un cambio de email primario verificado; con `user.deleted`, desvincular el
  `clerkId` del `User` (sin borrar sus turnos).
- **Criterios de aceptación:**
  - [ ] `user.updated` actualiza nombre/apellido y el email si el nuevo primario está verificado y no
    pertenece a otro `User`.
  - [ ] `user.deleted` deja `clerkId` en null y el `User` y sus turnos intactos.
  - [ ] Ambos eventos idempotentes en `WebhookEvent`; endpoint de Clerk suscripto a los dos eventos
    (documentado en ESTADO.md).
- **Sesiones:** —

## T015 — Después de iniciar sesión o registrarse, ir al home con la sesión cargada
- **Estado:** pendiente
- **Depende de:** —
- **Descripción:** hoy el destino depende de desde dónde se entra: los botones del header mandan
  `redirect_url` a la página actual y el respaldo (`NEXT_PUBLIC_CLERK_*_FALLBACK_REDIRECT_URL`) es
  `/dashboard`. Además, el link "Administración" se arma en el servidor (`AuthNav` → `getCurrentUser`)
  y puede no aparecer hasta refrescar. Definir si una página protegida (p. ej. `/dashboard`) vuelve a
  esa página tras el login o va igual al home.
- **Criterios de aceptación:**
  - [ ] Iniciar sesión o registrarse desde el header (o el menú mobile) termina en `/`.
  - [ ] Al llegar, el header muestra "Mis turnos", el avatar y, si es ADMIN, "Administración", sin
    refrescar.
  - [ ] Variables de redirección documentadas en MAPA.md y decisión nueva sobre el destino.
- **Sesiones:** —

## T016 — Pagos `pending` de Mercado Pago (efectivo/ticket) después del vencimiento
- **Estado:** pendiente
- **Depende de:** T005
- **Descripción:** MP informa los pagos en efectivo o con ticket como `pending` (`Payment` `PENDING`),
  y el barrido de D026 los pasa a `CANCELLED` al vencer la reserva aunque el ticket todavía se pueda
  pagar. Si se paga, D015 lo resuelve, pero: (a) al volver a `/reservar/pago` con `status=pending` y
  sin `payment_id` se muestra "venció" en vez de "se está procesando"; (b) una notificación `pending`
  posterior vuelve a poner el `Payment` en `PENDING` con el turno ya `EXPIRED`. Decidir cómo tratar
  estos pagos (p. ej. no cancelar un `Payment` con `mpPaymentId`, o limitar los medios de pago
  diferidos en la preferencia).
- **Criterios de aceptación:**
  - [ ] Decisión registrada sobre los pagos diferidos de MP frente al vencimiento.
  - [ ] `/reservar/pago` muestra un mensaje coherente para un pago `pending` con la reserva vencida.
  - [ ] Un `Payment` no queda `PENDING` sobre un turno `EXPIRED` sin que el barrido o la sincronización lo resuelvan.
- **Sesiones:** —

## T017 — Guardar y mostrar el motivo de reprogramación
- **Estado:** pendiente
- **Depende de:** T004
- **Descripción:** hoy el motivo de reprogramación solo viaja en el email (D027) y no queda en la
  base, así que el admin no lo ve en el panel. Opcional: guardarlo (p. ej. último motivo en
  `Appointment`) y mostrarlo en `/admin` (y quizás en Mis turnos). Requiere una decisión que
  reemplace a D027.
- **Criterios de aceptación:**
  - [ ] Decisión nueva que reemplace a D027.
  - [ ] El motivo de la última reprogramación se guarda (migración) y se muestra en el panel admin.
- **Sesiones:** —

## T018 — Modo de envío de emails por entorno
- **Estado:** hecha
- **Depende de:** —
- **Descripción:** hoy `sendEmail` (`src/lib/email.ts`) manda por Resend en cualquier entorno: las
  pruebas en desarrollo envían emails reales a clientes y admins, y las direcciones ficticias rebotan
  (afecta la reputación del dominio y gasta cupo). Agregar `EMAIL_MODE` evaluado solo en `sendEmail`:
  `send` (envía normal), `log` (no envía; loguea destinatario y asunto y guarda el HTML renderizado en
  un archivo para abrirlo en el navegador) y `redirect` (envía todo a `EMAIL_REDIRECT_TO` con el
  destinatario original en el asunto). Sin la variable: `send` en producción y `log` en el resto.
  Ejemplo del problema: en desarrollo el admin es `prueba+clerk_test@example.com` y Resend rechaza
  ese destinatario ("Invalid `to` field… example.com"), así que el aviso a admins falla en cada reserva.
- **Criterios de aceptación:**
  - [x] La resolución del modo y del destinatario es una función pura con tests de Vitest (incluye el
    valor por defecto según el entorno y `redirect` sin `EMAIL_REDIRECT_TO` → error claro o `log`).
  - [x] En desarrollo sin `EMAIL_MODE` una reserva no envía nada por Resend y deja el HTML del email.
  - [x] Con `EMAIL_MODE=redirect` los emails llegan solo a `EMAIL_REDIRECT_TO`.
  - [x] Variables documentadas en MAPA.md y decisión nueva registrada.
- **Sesiones:** 2026-12-05

## T019 — Error de prerender con `crypto.getRandomValues()` en `/`
- **Estado:** pendiente
- **Depende de:** —
- **Descripción:** al arrancar `npm run dev` el log muestra un error "blocking-prerender-crypto"
  (`crypto.getRandomValues()` durante el prerender de `/`). Lo vio el `tester` en la sesión de T009,
  antes de sus pruebas; no se reprodujo ni se investigó. Encontrar qué lo usa en el render de la home
  (componente propio, Clerk u otra dependencia) y resolverlo según la guía de Cache Components de
  Next 16 (`connection()`, Suspense o moverlo al cliente).
- **Criterios de aceptación:**
  - [ ] Causa identificada y anotada en la sesión.
  - [ ] `npm run dev` y `npm run build` sin ese error al cargar `/`.
- **Sesiones:** —

## T020 — Cliente de Resend creado recién al enviar
- **Estado:** pendiente
- **Depende de:** T018
- **Descripción:** `src/lib/resend.ts` tira error al importarse si falta `RESEND_API_KEY`, aunque
  `EMAIL_MODE` sea `log` (D029) y no se vaya a enviar nada. Crear el cliente de forma diferida (al
  primer envío en `send`/`redirect`) para que desarrollo y tests funcionen sin la clave, y de paso
  agregar `import "server-only"` a `resend.ts`.
- **Criterios de aceptación:**
  - [ ] Sin `RESEND_API_KEY` y con `EMAIL_MODE=log`, una reserva en desarrollo guarda el HTML sin
    errores.
  - [ ] Con `send`/`redirect` y sin la clave, el envío falla con un error claro (que atrapa
    `notifications.ts`).
- **Sesiones:** —
