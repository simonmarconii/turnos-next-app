# CLAUDE.md

Guía para Claude Code (claude.ai/code) al trabajar en este repositorio.

## Proyecto

Sistema web de reserva de turnos para **Pedicuría Virginia** (una sola profesional). Los clientes
reservan desde el celular, con o sin cuenta ("shadow accounts"), y pagan en el local o con Mercado
Pago Checkout Pro; reciben emails de confirmación, reprogramación y cancelación, y pueden gestionar
sus turnos en "Mis turnos". La administradora gestiona turnos, cobros, servicios y bloqueos de agenda
desde `/admin`.

Textos de UI y comentarios en **español rioplatense** ("Reservá", "Elegí").

## Stack

- **Next.js 16** (App Router, Turbopack, Cache Components, `src/proxy.ts` en lugar de middleware) ·
  **React 19** · **Tailwind v4**. Next 16 tiene cambios grandes: antes de usar una API de Next, leé
  la guía en `node_modules/next/dist/docs/` (ver `AGENTS.md`).
- **Prisma 7** (generator `prisma-client` → `src/generated/prisma`, adapter `@prisma/adapter-pg`)
  sobre **Supabase Postgres**.
- **Clerk** (auth) · **Resend + React Email** (emails) · **Mercado Pago** Checkout Pro (pagos) ·
  **Zod** · **Vitest** (tests).
- Alias `@/*` → `src/*`. Zona horaria del local: `America/Argentina/Buenos_Aires`.

## Comandos

```bash
npm run dev          # servidor de desarrollo
npm run build        # build de producción (también hace el type-check)
npm run lint         # ESLint (flat config, ignora src/generated)
npm test             # tests de Vitest (una pasada)
npm run test:watch   # Vitest en modo watch
npm run db:generate  # genera el cliente de Prisma en src/generated/prisma (corre también en postinstall)
npm run db:migrate   # prisma migrate dev — crea y aplica migraciones en prisma/migrations
npm run db:deploy    # prisma migrate deploy
npm run db:seed      # servicios de ejemplo + admin (ADMIN_EMAIL en .env.local); idempotente
npm run db:studio    # Prisma Studio
```

## Documentación (`docs/`)

Cada sesión arranca sin memoria: el contexto del proyecto vive en estos archivos.

| Archivo | Qué contiene | Quién lo actualiza |
|---|---|---|
| `docs/TAREAS.md` | Backlog activo: tareas `pendiente` y `hecha`, con criterios de aceptación y dependencias | `/cierre` (estado `hecha`, tareas nuevas); el usuario al pedir tareas nuevas |
| `docs/TAREAS-archivo.md` | Tareas `confirmada`, con fecha y commits | Solo `/confirmar` |
| `docs/ESTADO.md` | Foto actual del proyecto: qué funciona, bugs conocidos, deuda, config externa. Sin historial | `/cierre`, reescrito entero |
| `docs/MAPA.md` | Cómo está organizado el código: rutas, libs, componentes, modelo de datos, convenciones, env vars, tests | `/cierre`, si cambió la estructura o una convención |
| `docs/DECISIONES.md` | Decisiones `DXXX` con motivo y alternativas descartadas (reglas de negocio, pagos, UI, técnica, proceso) | `/cierre`, cuando se decide algo |
| `docs/sesiones/AAAA-MM-DD.md` | Registro de lo hecho cada día (una sección por sesión), según `.claude/skills/cierre/plantilla-sesion.md` | `/cierre` |

Reglas:
- **IDs de tarea** `T` + 3 dígitos (ej. `T012`), únicos y nunca reutilizados.
- **Estados:** `pendiente` → `hecha` → `confirmada`. `confirmada` solo lo pone `/confirmar` cuando el
  usuario lo pide; nunca se marca a mano.
- **Sincronización:** toda tarea que sale de `TAREAS.md` está en `TAREAS-archivo.md`, y ningún ID
  está en los dos.
- **Decisiones:** no se contradicen. Si algo choca con una decisión, se avisa antes de implementar;
  para cambiarla se agrega una nueva que la reemplace.
- **Código vs. docs:** si difieren, gana el código; se avisa la diferencia y se corrigen los docs.

## Flujo de trabajo

1. **`/inicio TXXX`** — lee ESTADO, las dos últimas sesiones, MAPA y DECISIONES, y el código relevante,
   y presenta un plan (alcance, archivos, pasos, reparto entre agentes, verificación). **No se escribe
   código hasta que el usuario aprueba el plan.**
2. **Implementación** con hasta tres agentes:
   - *Hilo principal:* orquesta y hace la lógica (datos, server actions, integraciones).
   - *Agente `ui-ux`* (`.claude/agents/ui-ux.md`): pantallas, componentes, estilos y copy.
   - *Agente `tester`* (`.claude/agents/tester.md`): tests de Vitest, lint, build y pruebas en el
     navegador contra los criterios de aceptación.
3. **`/cierre`** — verificación con el `tester`, resumen para aprobar, actualización de docs (TAREAS,
   ESTADO, MAPA, DECISIONES, sesión del día) y commit `TXXX: descripción` con aprobación.
4. **`/confirmar TXXX`** — el usuario confirma la tarea `hecha`: se mueve a `TAREAS-archivo.md` y se
   commitea `TXXX: confirmada`.

Lo que aparezca fuera del alcance de la tarea no se hace: se propone como tarea nueva.

## Convenciones clave

(Detalle en `docs/MAPA.md`.)
- Server Actions en `actions.ts` junto a cada ruta: validan argumentos, re-chequean permisos y
  devuelven `ActionResult`. Emails siempre en `after()`.
- Los `Decimal` de Prisma y las fechas se convierten a string en el servidor antes de llegar a
  Client Components.
- Fechas y horarios solo con `src/lib/dates.ts` (`DateKey`, `zonedTime`); reglas del local en
  `src/config/booking.ts`.
- Toda escritura que ocupe un horario usa `lockSchedule` + `isSlotAvailable` dentro de una transacción.
- Estilos con los tokens de `globals.css` y las clases de `src/components/ui.ts`.
- Una ruta pública nueva se agrega a `isPublicRoute` en `src/proxy.ts`.
