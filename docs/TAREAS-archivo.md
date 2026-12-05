# Tareas confirmadas (archivo)

Tareas que el usuario confirmó con `/confirmar TXXX`. Las mueve esa skill desde `TAREAS.md`; no se
editan a mano. Ningún ID puede estar a la vez acá y en `TAREAS.md`, y toda tarea que sale de
`TAREAS.md` tiene que estar acá.

Formato: el mismo que en `TAREAS.md`, con estado `confirmada` y además:

```
- **Confirmada:** AAAA-MM-DD
- **Commits:** abc1234, def5678
```

---

## T001 — Reestructurar la documentación y el flujo de trabajo
- **Estado:** confirmada
- **Depende de:** —
- **Descripción:** reemplazar `docs/documentacion_proyecto.md` por docs vivos (TAREAS, TAREAS-archivo,
  ESTADO, MAPA, DECISIONES, sesiones), ajustar las skills `/inicio`, `/cierre` y `/confirmar`, crear
  los agentes `ui-ux` y `tester` y reescribir `CLAUDE.md`.
- **Criterios de aceptación:**
  - [x] Los seis documentos existen con su formato y contenido inicial migrado de la spec y del código.
  - [x] Las skills usan los estados pendiente/hecha/confirmada y sesiones `docs/sesiones/AAAA-MM-DD.md`.
  - [x] Existen `.claude/agents/ui-ux.md` y `.claude/agents/tester.md`.
  - [x] `CLAUDE.md` describe proyecto, stack, comandos, docs y flujo de trabajo.
  - [x] `docs/documentacion_proyecto.md` eliminado y sin referencias en el código.
- **Sesiones:** 2026-12-04
- **Confirmada:** 2026-12-04
- **Commits:** 2176460

## T002 — Base de tests con Vitest
- **Estado:** confirmada
- **Depende de:** —
- **Descripción:** instalar Vitest para testear la lógica pura y dejar tests iniciales de fechas y
  reglas de turnos.
- **Criterios de aceptación:**
  - [x] `npm test` corre Vitest y pasa.
  - [x] Tests de `src/lib/dates.ts` (zona horaria, bordes de mes) y `src/lib/appointments.ts`
    (24 hs, `effectiveStatus`, permisos, `paymentLabel`).
  - [x] `npm run lint` y `npm run build` siguen pasando.
- **Sesiones:** 2026-12-04
- **Confirmada:** 2026-12-04
- **Commits:** 2176460

## T003 — Webhook de Clerk `user.created`
- **Estado:** confirmada
- **Depende de:** —
- **Descripción:** ruta `POST /api/webhooks/clerk` que verifique la firma (svix), registre el evento
  en `WebhookEvent` (provider `CLERK`, `externalId` = `svix-id`) y vincule el `clerkId` al `User` por
  email verificado. Hoy la vinculación solo ocurre en `getCurrentUser` (D007).
- **Criterios de aceptación:**
  - [x] Firma inválida → 401; evento repetido → 200 sin reprocesar.
  - [x] `user.created` con email verificado existente vincula el `clerkId`; si no existe, crea el `User`.
  - [x] Nueva variable de entorno documentada en MAPA.md.
- **Sesiones:** 2026-12-04
- **Confirmada:** 2026-12-04
- **Commits:** 5487a74

## T005 — Persistir el vencimiento de reservas de Mercado Pago
- **Estado:** confirmada
- **Depende de:** —
- **Descripción:** hoy el vencimiento es solo en lectura (D012). Que un `PENDING_PAYMENT` con
  `reservedUntil` vencido pase a `EXPIRED` en la base y su `Payment` pendiente a `CANCELLED`. Decidir
  mecanismo (cron vs. escritura lazy) y registrarlo en DECISIONES.
- **Criterios de aceptación:**
  - [x] Decisión registrada (reemplaza a D012).
  - [x] Después del vencimiento, turno y pago quedan actualizados en la base.
  - [x] Un pago aprobado tardío sigue funcionando como en D015.
- **Sesiones:** 2026-12-04
- **Confirmada:** 2026-12-04
- **Commits:** ccf58d7

## T004 — Motivo opcional al reprogramar
- **Estado:** confirmada
- **Depende de:** —
- **Descripción:** campo opcional "Motivo" en el modal de reprogramar (admin y cliente) que se
  incluya en el email de turno reprogramado.
- **Criterios de aceptación:**
  - [x] El modal muestra el campo opcional en admin y en Mis turnos.
  - [x] El email de reprogramación muestra el motivo si se cargó y no muestra nada si no.
  - [x] El motivo se valida en el servidor (largo máximo).
- **Sesiones:** 2026-12-05
- **Confirmada:** 2026-12-05
- **Commits:** b73361a

## T009 — Ajustes del paso 4 del wizard y pantalla final
- **Estado:** confirmada
- **Depende de:** —
- **Descripción:** "Pagar con Mercado Pago" como botón principal y "Pagar en el local" como
  secundario; texto "Te reservamos el horario por 10 minutos mientras completás el pago. Si no se
  completa, el horario se libera."; en la pantalla final, "Te enviamos los detalles a {email}".
- **Criterios de aceptación:**
  - [x] Jerarquía de botones y texto de los 10 minutos visibles en mobile y desktop.
  - [x] La pantalla final muestra el email al que se mandaron los detalles.
- **Sesiones:** 2026-12-05
- **Confirmada:** 2026-12-05
- **Commits:** 1666dc5

## T018 — Modo de envío de emails por entorno
- **Estado:** confirmada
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
- **Confirmada:** 2026-12-05
- **Commits:** 88f2533
