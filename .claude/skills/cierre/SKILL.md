---
name: cierre
description: Cierra la sesión actual: verifica con el agente tester, actualiza docs, registra la sesión y prepara el commit. Uso: /cierre
disable-model-invocation: true
---

# Cierre de sesión

## Contexto
!`git status --short`
!`git diff --stat`

Sesión de hoy (si ya existe, se agrega una sección nueva):
!`ls docs/sesiones/ | sort -r | head -1`

## 1. Verificar (antes de cualquier otra cosa)
- Lanzá el agente `tester` con: la tarea, sus criterios de aceptación y los
  archivos tocados. El tester corre `npm test`, `npm run lint` y
  `npm run build`, escribe tests de la lógica pura nueva y prueba en el
  navegador los criterios de UI/flujo.
- Revisá su informe: cada criterio tiene que decir cómo se verificó.
  "Debería funcionar" no cuenta como verificado.
- Si algo falla o no se pudo verificar, la tarea **sigue "pendiente"** y
  queda anotado en la sesión qué falta.

## 2. Resumen y aprobación
Antes de escribir nada, mostrame:
- Qué se hizo y qué quedó pendiente
- La tabla de verificación del tester (criterio → cómo → resultado)
- Estado propuesto de la tarea (pendiente / hecha)
- Qué archivos de docs vas a cambiar y por qué
Esperá mi OK.

## 3. Actualizar docs (solo lo que cambió)
- **TAREAS.md:** si todo se verificó, estado "hecha" y criterios tildados.
  NUNCA pongas "confirmada"; eso lo hace /confirmar. Agregá la fecha de hoy
  en "Sesiones". Agregá las tareas nuevas propuestas al final con el próximo
  ID libre (mayor entre TAREAS.md y TAREAS-archivo.md + 1) y estado
  "pendiente".
- **ESTADO.md:** reescribilo entero como foto del presente (y la fecha de
  "Última actualización"). No agregues historial; eso va en la sesión.
- **MAPA.md:** si cambió la estructura o una convención (carpetas, rutas,
  módulos, funciones principales, scripts, variables de entorno).
- **DECISIONES.md:** si se tomó una decisión, agregá una entrada con el
  próximo ID: decisión, motivo, alternativas descartadas, fecha. Antes,
  revisá que no contradiga ninguna existente; si la cambia, la nueva dice
  "Reemplaza a DXXX" y la vieja se marca "(reemplazada por DYYY)".
- **Sesión:** `docs/sesiones/AAAA-MM-DD.md` con la fecha de hoy, usando
  plantilla-sesion.md de esta carpeta. Si el archivo ya existe, agregá una
  sección "## Sesión N" al final; si no, crealo.

## 4. Commit
Proponé un mensaje con formato "<ID>: descripción corta" que incluya
código y docs juntos. Commiteá solo cuando lo apruebe.

## Reglas
- Escribí el registro de sesión para alguien que no vio esta
  conversación: la próxima sesión de Claude arranca sin memoria.
- No inventes resultados. Si algo no se probó, decilo.
