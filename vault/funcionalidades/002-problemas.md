---
tipo: funcionalidad
estado: en-revision
fecha: 2026-12-25
resumen: 80 problemas de Lichess en los mundos, 1.770 libres por nivel, problema del día y repaso de los fallados
responsable: Manel
tarea:
---

# Problemas y problema del día

## Para qué

Que haya algo real que practicar cada día y que lo que se falla no se olvide.

## Preguntas y respuestas

| Pregunta | Respuesta | Quién |
|---|---|---|
| ¿De dónde salen? | De la base pública de Lichess | Manel, al aprobar el plan |
| ¿Qué nivel tienes? | Principiante | Manel |
| ¿Cómo se explican los fallos? | Con reglas propias, sin IA de pago | Manel |
| ¿Cuántos por mundo? | 10, y hay que resolverlos todos | Manel |
| ¿Y si fallas el del día? | Se reintenta, con menos premio | Manel |
| ¿Cuándo vuelven los fallados? | Al día siguiente, a los 3 y a los 7 | Manel |

## Criterios de aceptación

- [x] CA1 · Dado un mundo, cuando no están resueltos sus 10 problemas, entonces el jefe no se puede retar.
- [x] CA2 · Dado un problema, cuando se resuelve a la primera y sin pistas, entonces da 10 monedas; si no, 3. Repetirlo no da nada.
- [x] CA3 · Dado un día, cuando dos personas abren el problema del día, entonces es el mismo. Da 30 monedas a la primera y 10 si no, una vez al día.
- [x] CA4 · Dado un problema fallado o con pista, cuando pasan 1, 3 y 7 días, entonces aparece en el repaso. Fallarlo allí empieza de nuevo.
- [x] CA5 · Dada la práctica libre, cuando se pide otro problema, entonces es de tu nivel y no lo has resuelto. El nivel sube y baja con los resultados.
- [x] CA6 · Dada una jugada mala, cuando deja la pieza donde la capturan gratis, entonces el aviso lo dice.
- [x] CA7 · Dado que juegan negras, cuando se abre el problema, entonces el tablero se ve desde su lado.
- [x] CA8 · Dado el progreso de la versión anterior, cuando se abre esta, entonces se conserva.

## Fuera de alcance

Gastar monedas (tarea 004), flechas en el tablero y problemas que piden coronar otra pieza que no sea dama.

## Seguridad y datos

Todo queda en el dispositivo. Lo que se lee del guardado se valida campo a campo. Las monedas se pueden trucar desde el navegador: no importa mientras no haya cuentas.

## Datos

- Los genera `web/herramientas/extraer-problemas.mjs` y no se editan a mano. Cada solución se juega entera al generarlos y otra vez en las pruebas.
- El CSV de partida es una copia recortada de la base de Lichess (CC0), de 27.778 problemas, del repositorio `UtsavMurarka/chess-tutor-harness`. Se usó porque la descarga oficial no estaba accesible al hacerlo. El guion también acepta el CSV oficial, `https://database.lichess.org/lichess_db_puzzle.csv.zst`, descomprimido.
- `FEN` es la posición de **antes** de la jugada del rival: la primera de `Moves` es suya.

## Qué pasó

- La tarea se hizo desde el chat, no con `andamio:hacer`: no pasó por los agentes de revisión.
- El código y las pruebas se escribieron juntos, no la prueba primero.
- El problema del día sale de los de nivel 700 a 1200: 600 días sin repetir.
- Se añadió la versión de ordenador, con el tablero grande y el panel al lado.
