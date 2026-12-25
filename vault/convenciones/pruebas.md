---
tipo: convencion
estado: vigente
fecha: 2026-12-25
resumen: Prueba antes que código, qué se prueba y cuánto se exige
---

# Pruebas

1. Cada criterio de aceptación tiene al menos una prueba, escrita **antes** del código y vista en rojo.
2. La prueba va en un commit `test:` anterior al `feat:` o `fix:`.
3. Cada fallo corregido deja una prueba que lo habría detectado.
4. Una prueba no se afloja para que pase. Si estaba mal, se explica en la PR.

| Nivel | Exigencia |
|---|---|
| completo | 80 % de cobertura global y 90 % del código nuevo. En las rutas de `critico`, además, pruebas de mutación |
| prototipo | Que arranque y pruebas de la lógica que duela romper |

Los umbrales se ponen en la herramienta de cada lenguaje, dentro de la orden `tests`, para que la CI los haga cumplir.
