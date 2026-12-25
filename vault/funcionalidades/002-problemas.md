---
tipo: funcionalidad
estado: diseno
fecha: 2026-12-25
resumen: Problemas de Lichess por nivel y tema, problema del día y repaso de los fallados
responsable: Manel
tarea:
---

# Problemas y problema del día

## Preguntas y respuestas

| Pregunta | Respuesta | Quién |
|---|---|---|
| ¿De dónde salen? | De la base pública de Lichess | Manel, al aprobar el plan |
| ¿Qué nivel tienes? | Principiante | Manel |
| ¿Cómo se explican los fallos? | Con reglas propias y flechas, sin IA de pago | Manel |

## Diseño acordado

- Un problema del día igual para todos.
- Problemas libres de tu nivel, sin límite.
- Problemas de cada mundo, que abren el reto al jefe.

## Datos

- Base oficial: `https://database.lichess.org/lichess_db_puzzle.csv.zst`, de dominio público. Más de seis millones de problemas y cientos de megas: se descarga fuera del repositorio y un guion extrae la muestra.
- La posición (`FEN`) es la de **antes** de la jugada del rival. La primera jugada de `Moves` es suya; la solución empieza en la segunda.
- En el repositorio va solo la muestra elegida y el guion que la genera, para poder repetirla.

## Por preguntar

- Cuántos problemas por mundo. Propuesta: 12, y se reta al jefe con 8 resueltos.
- Si el problema del día se puede reintentar. Propuesta: sí, pero solo a la primera da el premio entero.
- Cada cuánto vuelven los fallados. Propuesta: al día siguiente, a los tres días y a la semana.
