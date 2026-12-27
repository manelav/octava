---
tipo: error
estado: corregido
fecha: 2026-12-27
resumen: Un worker servido por el service worker pierde lo que va tras la almohadilla de su dirección
---

# El motor no arrancaba en la segunda visita

## Qué se vio

La primera vez el rival contestaba. Al volver a abrir la app se quedaba pensando para siempre.

## Causa

Stockfish buscaba su `.wasm` en la dirección que se le pasaba tras la almohadilla. Cuando el archivo lo sirve el service worker, esa parte se pierde, y el motor pedía un archivo que no existe.

## Arreglo

`vite.config.ts` publica el `.js` y el `.wasm` en `/motor`, juntos y con el mismo nombre. El motor encuentra el segundo por su propia ruta.

## Prueba que lo detecta

Ninguna automática todavía. A mano: abrir la app, recargar y jugar contra un rival; después, lo mismo sin conexión.

## Lección

Lo que depende del navegador (workers, modo sin conexión, instalación) se prueba en un navegador de verdad, **en la segunda visita** y sin conexión. Las pruebas con un motor simulado no lo cubren. Conviene automatizarlo con una prueba de navegador en la CI.
