---
tipo: funcionalidad
estado: diseno
fecha: 2026-12-25
resumen: Ocho mundos con jefe, jefe final muy difícil y después un modo infinito
responsable: Manel
tarea:
---

# Camino, jefes y modo infinito

## Preguntas y respuestas

| Pregunta | Respuesta | Quién |
|---|---|---|
| ¿Qué hace falta para retar a un jefe? | Superar antes problemas de algún estilo | Manel |
| ¿Se acaba? | Hay un jefe final difícil; después, un modo infinito cada vez más duro | Manel |
| ¿Reglas especiales? | No, ajedrez normal | Manel |
| ¿Ayudas? | Pistas y deshacer, muy pocas | Manel |
| ¿Estilo roguelike? | «También me puede molar» | Manel |

## Propuesta de Claude, por confirmar

- **Al perder** contra un jefe: antes de volver a retarlo resuelves tres problemas sacados de tus errores en esa partida.
- **Ayudas:** dos pistas y un deshacer por partida. Contra el jefe final, ninguna.
- **Modo infinito:** una vida. Cada victoria sube el nivel del rival y se guarda tu récord. Aquí sí va el estilo roguelike.

## Orden propuesto

1. Partida completa contra un jefe, con Stockfish en segundo plano para que la pantalla no se pare.
2. Los ocho jefes, cada uno con su nivel y su estilo.
3. Análisis de tus errores y la revancha con problemas sacados de ellos.
4. Jefe final y modo infinito.

Cada punto es una tarea y una PR.

## Riesgos

Stockfish en niveles bajos no juega como una persona: alterna jugadas perfectas con regalos. Hay que probar cómo hacer creíbles los primeros rivales.
