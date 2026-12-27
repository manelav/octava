---
tipo: funcionalidad
estado: en-revision
fecha: 2026-12-27
resumen: Partidas contra ocho jefes con Stockfish, análisis de tus errores, revancha y modo infinito
responsable: Manel
tarea:
---

# Camino, jefes y modo infinito

## Para qué

Que lo practicado se use en partidas de verdad y que cada derrota enseñe algo.

## Preguntas y respuestas

| Pregunta | Respuesta | Quién |
|---|---|---|
| ¿Qué hace falta para retar a un jefe? | Superar antes los problemas de su mundo | Manel |
| ¿Se acaba? | Hay un jefe final difícil; después, un modo infinito cada vez más duro | Manel |
| ¿Reglas especiales? | No, ajedrez normal | Manel |
| ¿Ayudas? | Dos pistas y un deshacer por partida. Contra La Dama, ninguna | Manel |
| ¿Y si pierdes contra un jefe? | Resuelves hasta tres problemas sacados de tus errores y vuelves a retarlo | Manel |
| ¿Cómo es el modo infinito? | Una vida; cada victoria trae un rival mejor y se guarda el récord | Manel |

## Criterios de aceptación

- [x] CA1 · Dada una partida, cuando se mueve, entonces se cumplen las reglas normales, con tablas por repetición y elección de pieza al coronar.
- [x] CA2 · Dado un jefe, cuando se le gana por primera vez, entonces se abre el mundo siguiente y da 200 monedas.
- [x] CA3 · Dada una derrota, cuando acaba el análisis, entonces se ven hasta tres errores, con su motivo, y hay que resolverlos antes de volver.
- [x] CA4 · Dadas unas tablas, cuando acaba la partida, entonces no se vence al jefe y se le puede retar al momento.
- [x] CA5 · Dada una partida, cuando se gastan las ayudas, entonces no vuelven. Contra La Dama no hay.
- [x] CA6 · Dada una partida a medias, cuando se cierra la app, entonces se sigue donde estaba.
- [x] CA7 · Dado el modo infinito, cuando se gana, entonces el siguiente rival juega mejor; al perder, la racha vuelve a cero y el récord se queda.
- [x] CA8 · Dado que no hay conexión, cuando la app ya se abrió antes, entonces se puede jugar.

## Fuera de alcance

Reloj, notación en pantalla, repaso de la partida jugada a jugada y elección de color.

## Seguridad y datos

La partida y la revancha guardadas se rehacen al leerlas: si no son legales, se tiran.

## Cómo juegan

Cada rival ve todas las jugadas valoradas por Stockfish a poca profundidad y elige con un **despiste**: un error al azar en la valoración, mayor cuanto más flojo es. Además prefiere un tipo de jugada, que le da carácter. Se ajusta en `web/src/dominio/rival.ts` y se mide con `node herramientas/medir-rivales.mjs`.

| Emparejamiento (16 partidas cada uno) | Puntos del primero |
|---|---|
| Pau contra uno que mueve al azar | 100 % |
| Lola contra Pau | 66 % |
| Nuria contra Lola | 81 % |
| Blas contra Nuria | 88 % |
| Greta contra Blas | 66 % |
| Teo contra Greta | 88 % |
| Inés contra Teo | 72 % |
| La Dama contra Inés | 94 % |
| La Dama contra Stockfish limitado a 1320 | 100 % |

Con dama contra rey rematan las 8 de 8 partidas Pau, Greta y La Dama (`medir-rivales.mjs remates`).

Son pocas partidas: sirven para ver que la escalera sube, no para poner un nivel exacto. **Falta ajustarlo jugando personas.**

## Qué pasó

- La revisión de un agente que no había visto el código encontró dos fallos que bloqueaban y que las 87 pruebas no veían: la revancha se podía saltar con la flecha de volver, y una pista que llegaba tarde borraba jugadas. También que los jefes no sabían rematar y que la revancha rechazaba jugadas igual de buenas. Está corregido, cada cosa con su prueba.
- Queda para después: si se abren dos pestañas a la vez, gana la última que guarda.

- El motor no arrancaba a partir de la segunda visita, con el modo sin conexión activo. Las pruebas usaban un motor simulado y no lo vieron; salió al jugar en un navegador. Está en [[2026-12-27-motor-sin-conexion]].
- Se hizo en una sola PR en vez de cuatro: las piezas no servían por separado.
