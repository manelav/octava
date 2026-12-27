---
tipo: funcionalidad
estado: en-revision
fecha: 2026-12-27
resumen: Tiradas con monedas, 38 tableros, fondos y piezas, botín de jefes, racha y minijuego del caballo
responsable: Manel
tarea:
---

# Monedas y cosméticos

## Para qué

Dar ganas de volver cada día, premiando practicar. Nada da ventaja ni se paga con dinero.

## Preguntas y respuestas

| Pregunta | Respuesta | Quién |
|---|---|---|
| ¿Cómo se consiguen? | Tiradas con monedas, botín exclusivo de cada jefe y minijuego diario | Manel |
| ¿Dan ventaja? | No, solo cambian el aspecto | Manel |
| ¿Hay racha? | Sí, con días de descanso | Manel |
| ¿Precio y probabilidades? | 100 monedas; 70 % común, 25 % raro, 5 % legendario; sin repetidos | Manel |
| ¿Cómo es el minijuego? | El caballo captura todas las piezas posibles en 60 segundos; hasta 40 monedas al día | Manel |

## Decisiones de Claude, por revisar

- **Legendario asegurado cada 20 tiradas**, no cada 40: hay 27 premios y nunca se repiten, así que el de 40 no llegaría nunca.
- Cuando se acaba una rareza, su probabilidad se reparte entre las demás. En pantalla salen siempre las que valen **en ese momento**.
- **Racha:** cuenta un día al resolver un problema o acabar una partida. Se empieza con 1 descanso, se gana otro cada 7 días y se guardan 2 como mucho. No da monedas: perderla no quita nada.
- El minijuego paga 2 monedas por captura, solo la primera ronda del día. Después se puede jugar por el récord.
- El botín de cada jefe se tiene por haberlo vencido. Quien ya lo venció, ya lo tiene.

## Criterios de aceptación

- [x] CA1 · Dadas 100 monedas, cuando se tira, entonces cuesta 100 y sale un premio que no se tenía. Con menos, no se puede.
- [x] CA2 · Dada una tirada, cuando se ven las probabilidades, entonces son las que se usan, y suman 100 %.
- [x] CA3 · Dadas 9 tiradas sin raro, cuando se tira, entonces sale raro o mejor. Dadas 19 sin legendario, sale legendario.
- [x] CA4 · Dado un premio que se tiene, cuando se pone, entonces cambia el tablero, el fondo o las piezas, y se recuerda. Uno que no se tiene no se puede poner.
- [x] CA5 · Dado un jefe vencido, entonces su botín está en la colección; no sale en las tiradas.
- [x] CA6 · Dado un día de práctica, entonces la racha sube una vez. Los días saltados gastan descansos; si no hay bastantes, vuelve a 1.
- [x] CA7 · Dado el minijuego, cuando se acaban los 60 segundos, entonces paga 2 por captura, 40 como mucho, una vez al día, y guarda el récord.
- [x] CA8 · Dado cualquier aspecto, entonces los textos y las piezas se siguen viendo bien.

## Plan

| Criterio | Cambio | Capa |
|---|---|---|
| CA1, CA2, CA3, CA5 | `recompensas.ts` | dominio |
| CA6 | `racha.ts`, llamada al resolver y al acabar | dominio |
| CA7 | `caballo.ts` y `PantallaCaballo` | dominio, ui |
| CA4, CA8 | `cosmeticos.ts` con los colores, `aspecto.ts` y `PantallaColeccion` | contenido, ui |

Datos: campos nuevos en el progreso guardado, con valor por defecto si faltan.

## Colores

Están en `web/src/contenido/cosmeticos.ts`. Una prueba mide el contraste de los 38: el texto sobre cada fondo, las dos casillas de cada tablero y los dos bandos de cada juego de piezas. Un color que no llegue no pasa.

## Fuera de alcance

Sonidos, animaciones largas, premios del modo infinito y compartir la colección.

## Qué pasó

- Esta vez las pruebas del dominio se escribieron antes que el código. Las de las pantallas, después.
- La revisión de un agente que no había visto el código no encontró nada que bloqueara, pero sí ocho cosas que corregir: coordenadas poco legibles en cuatro tableros, una garantía de legendario cuando ya no quedaban, el minijuego cobrando el día equivocado a medianoche, el foco del teclado perdido y otras menores. Están corregidas.
