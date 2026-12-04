---
name: inicio
description: Inicia una sesión enfocada en una tarea de docs/TAREAS.md y presenta el plan (sin escribir código). Uso: /inicio T012
disable-model-invocation: true
---

# Inicio de sesión: tarea $ARGUMENTS

## Contexto actual
Estado del proyecto:
!`cat docs/ESTADO.md`

Últimos commits:
!`git log --oneline -10`

Cambios sin commitear:
!`git status --short`

Últimas sesiones (archivos `AAAA-MM-DD.md`, el más reciente primero):
!`ls docs/sesiones/ | sort -r | head -2`

## Pasos
1. Buscá la tarea $ARGUMENTS en docs/TAREAS.md.
   - Si no existe, si su estado no es "pendiente", si no tiene criterios de
     aceptación, o si alguna tarea de "Depende de" no está "confirmada" en
     docs/TAREAS-archivo.md: FRENÁ y avisame. No planees.
2. Leé las dos últimas sesiones listadas arriba (cada archivo puede tener
   varias secciones "## Sesión N"). Si dejaron pendientes relacionados con
   esta tarea, mencionalos.
3. Si hay cambios sin commitear, avisame antes de seguir.
4. Leé docs/MAPA.md y después solo el código relevante para la tarea. Si la
   tarea usa APIs de Next, leé la guía correspondiente en
   `node_modules/next/dist/docs/` (ver AGENTS.md).
5. Buscá en docs/DECISIONES.md todo lo que la tarea toque. No contradigas una
   decisión sin señalarlo: si hace falta cambiarla, proponé una decisión nueva
   que la reemplace.
6. Presentá el plan con este formato exacto:
   - **Tarea:** ID y descripción en una línea
   - **Alcance:** qué se va a hacer
   - **Fuera de alcance:** qué NO se va a tocar
   - **Archivos a modificar/crear:** lista
   - **Pasos:** numerados
   - **Reparto entre agentes:**
     - *Hilo principal:* lógica, datos, server actions, integración.
     - *Agente `ui-ux`:* componentes y pantallas (o "no aplica").
     - *Agente `tester`:* qué tests escribe y qué verifica en el navegador.
   - **Verificación:** cómo se comprueba cada criterio de aceptación
   - **Decisiones:** decisiones relacionadas (IDs) y decisiones nuevas a tomar
   - **Dudas o riesgos:** si hay
   - **Tareas nuevas propuestas:** cosas detectadas fuera de alcance

## Reglas
- Trabajá solo en $ARGUMENTS. Si ves algo para mejorar fuera del alcance,
  va a "Tareas nuevas propuestas", no al plan.
- No escribas código hasta que apruebe el plan.
- Una vez aprobado: el hilo principal implementa la lógica, delega la UI al
  agente `ui-ux` (pasándole la tarea, los archivos y las decisiones de
  identidad visual que aplican) y, al terminar, se pasa a `/cierre`.
- Si la tarea no entra razonablemente en una sesión, proponé dividirla
  en subtareas (con IDs nuevos) en lugar de planearla entera.
- Si el código contradice lo que dicen los docs, gana el código: avisame
  de la diferencia.
