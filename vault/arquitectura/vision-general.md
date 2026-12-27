---
tipo: arquitectura
estado: vigente
fecha: 2026-12-25
resumen: Web en React con el ajedrez dentro del navegador; el servidor en Spring Boot llega en la etapa 4
---

# Visión general

## Piezas

- `web/`: aplicación instalable en React y TypeScript. Funciona sin conexión y sin cuenta.
- `servidor/` (etapa 4): API en Java con Spring Boot y PostgreSQL. Cuentas opcionales, progreso y reparto de problemas.

## Capas de `web/src`

| Capa | Qué contiene | Puede usar |
|---|---|---|
| `dominio` | Reglas del camino, los ejercicios, las partidas y los rivales. Sin React ni navegador | Nada, salvo `chess.js` |
| `contenido` | Mundos y problemas de Lichess, generados por `web/herramientas` | `dominio` |
| `aplicacion` | Contratos con el exterior | `dominio` |
| `infraestructura` | Guardado local y motor Stockfish en un hilo aparte; después, servidor | `dominio`, `aplicacion` |
| `ui` | Pantallas, piezas y textos | `dominio`, `aplicacion`, `contenido` |

`main.tsx` une las piezas. Las reglas están en `andamio.json` y se comprueban solas.

## Datos y confianza

Hoy solo se guarda el progreso (problemas, nivel, monedas, repasos y partida a medias), en el dispositivo. Lo que se lee de ahí se valida, porque cualquiera puede cambiarlo. Cuando haya cuentas, el servidor no podrá fiarse de las monedas que diga el navegador.
