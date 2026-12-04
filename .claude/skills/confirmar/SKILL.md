---
name: confirmar
description: Marca una tarea "hecha" como confirmada y la mueve a docs/TAREAS-archivo.md. Uso: /confirmar T012
disable-model-invocation: true
---

# Confirmar tarea $ARGUMENTS

## Evidencia
Entrada en TAREAS.md:
!`grep -n -A14 "^## $ARGUMENTS " docs/TAREAS.md`

¿Ya está en el archivo?
!`grep -n "^## $ARGUMENTS " docs/TAREAS-archivo.md || echo "no"`

Commits de la tarea:
!`git log --oneline --grep="$ARGUMENTS"`

Sesiones que mencionan la tarea:
!`grep -l "$ARGUMENTS" docs/sesiones/*.md`

Cambios sin commitear:
!`git status --short`

## Pasos
1. Si la tarea no existe en TAREAS.md, si ya está en TAREAS-archivo.md, o si
   su estado no es "hecha": FRENÁ y avisame. Solo se confirma lo que está
   "hecha".
2. Si hay cambios sin commitear, avisame antes de seguir.
3. Mostrame un resumen de 3-4 líneas: qué se hizo según la última sesión
   que la menciona y qué commits la componen. Esperá mi OK.
4. Mové la entrada completa de docs/TAREAS.md a docs/TAREAS-archivo.md
   (al final, reemplazando el comentario de "todavía no hay tareas" si
   está), con estado "confirmada" y las líneas
   `- **Confirmada:** <fecha de hoy AAAA-MM-DD>` y
   `- **Commits:** <hashes cortos>`.
5. Verificá la sincronización: el ID no aparece como "## $ARGUMENTS" en
   TAREAS.md y aparece una sola vez en TAREAS-archivo.md.
6. Si alguna tarea de TAREAS.md tenía a $ARGUMENTS en "Depende de", avisame
   cuáles quedaron desbloqueadas (todas sus dependencias confirmadas).
7. Commit: "$ARGUMENTS: confirmada".

## Reglas
- No modifiques código ni otros docs. Esta skill solo mueve la tarea.
