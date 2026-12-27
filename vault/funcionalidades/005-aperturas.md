---
tipo: funcionalidad
estado: en-revision
fecha: 2026-12-27
resumen: Entrenador de aperturas con nueve líneas, la idea de cada jugada y repaso espaciado
responsable: Manel
tarea:
---

# Entrenador de aperturas

## Para qué

Salir de la apertura con una posición sana y sabiendo por qué, no de memoria.

## Preguntas y respuestas

| Pregunta | Respuesta | Quién |
|---|---|---|
| ¿Va en la primera versión? | Sí | Manel |
| ¿Qué nivel? | Principiante | Manel |
| ¿Con cuáles empezar? | La Italiana con blancas y, con negras, respuesta a e4 y a d4 | Manel |

## Decisiones de Claude, por revisar

- Tres líneas por apertura, de 5 a 7 jugadas tuyas. Una de ellas enseña a parar el mate del pastor.
- Una línea se **aprende** con la jugada marcada y su idea, y luego se hace **sin ayuda**. Solo cuenta si sale sin fallos.
- Una línea sabida vuelve a los 1, 3, 7, 14 y 30 días. A partir de ahí, cada 30. Un fallo la devuelve al día siguiente.
- La primera vez que sale una línea sin fallos da 20 monedas. Los repasos no dan.

## Criterios de aceptación

- [x] CA1 · Dada una línea nueva, cuando se abre, entonces marca cada jugada y dice su idea; al acabar, pide hacerla sin ayuda.
- [x] CA2 · Dada una línea sin ayuda, cuando sale sin fallos, entonces queda sabida, da 20 monedas la primera vez y se programa su repaso.
- [x] CA3 · Dada una línea sin ayuda, cuando hay un fallo, entonces no cuenta, se dice que la línea sigue por otro lado y se puede repetir.
- [x] CA4 · Dado el día de repaso, cuando se abre el camino, entonces se ve cuántas tocan.
- [x] CA5 · Dada una línea con negras, cuando se abre, entonces el tablero se ve desde su lado y el rival mueve primero.
- [x] CA6 · Dada cualquier línea, entonces todas sus jugadas son legales y cada una de las tuyas tiene explicación en los dos idiomas.

## Plan

| Criterio | Cambio | Capa |
|---|---|---|
| CA1 a CA5 | `apertura.ts` | dominio |
| CA6 | `aperturas.ts` | contenido |
| Todos | `PantallaAperturas` y `PantallaLinea`, acceso en el camino | ui |

## Fuera de alcance

Árbol de variantes, crear líneas propias y jugar contra los jefes desde una línea.

## Qué pasó

- Las jugadas propias se comprobaron con Stockfish a profundidad 17. Se cambió una: en «El cebo de d4», la última era Ag5 y perdía ventaja; ahora es c3.
- La revisión independiente encontró que un fallo en un repaso se borraba saliendo de la línea. Ahora se apunta al momento.
- Sin ayuda ya no se enseña la idea de la jugada anterior: tras la respuesta del rival, algunas dejaban de ser ciertas.
- Pendiente para otra tarea: al abrir cualquier pantalla, el foco del teclado no va al título.
