# Octava

Este proyecto usa Andamio. La memoria está en `vault/` y las reglas que se comprueban solas, en `andamio.json`.

## Cómo se trabaja

1. Lee solo las notas del vault que toquen (skill `andamio:contexto`).
2. Una tarea, de principio a fin: `andamio:hacer`. Por pasos: `disenar`, `planificar`, `construir` y `revisar`.
3. No escribas código sin un plan aprobado por una persona. Un arreglo pequeño solo necesita decir qué vas a cambiar.
4. Si falta un dato, pregunta. No inventes requisitos, campos, precios ni diseños.
5. El cambio más pequeño que cumpla los criterios. Sin extras «por si acaso».
6. Las decisiones importantes se escriben en el vault en la misma PR que el código.

## Órdenes

- Todo: `node .andamio/comprobar.mjs ci`
- Rápido: `node .andamio/comprobar.mjs rapido`

## Lo que no se ve en el código

- `mundos.json` y `libres.json` se generan con `web/herramientas/extraer-problemas.mjs`. No se editan a mano.
- Los nombres de los jefes son provisionales.
- Toda jugada y todo problema se valida con `chess.js`. No escribas posiciones «a ojo»: la prueba de contenido las comprueba.
- Cada texto va en los dos idiomas en `web/src/ui/textos.ts`.
- `glob` está fijado en `web/package.json` porque la versión que trae el generador del modo sin conexión tiene fallos conocidos.
- Los colores salen de las variables de `web/src/ui/estilos.css`.
- El motor se publica en `/motor` desde `web/vite.config.ts`. Si lo tocas, pruébalo en un navegador, en la segunda visita y sin conexión.
- Lo fuerte que juega cada jefe está en `web/src/dominio/rival.ts`. Tras cambiarlo, mide con `medir-rivales.mjs`.
