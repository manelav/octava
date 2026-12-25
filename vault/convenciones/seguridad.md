---
tipo: convencion
estado: vigente
fecha: 2026-12-25
resumen: Mínimos de seguridad de cada cambio y qué comprueba la CI
---

# Seguridad

## En cada cambio

- Lo que llega de fuera se valida en el servidor.
- Cada ruta privada comprueba quién es y si puede tocar ese dato concreto.
- Consultas con parámetros, nunca juntando texto.
- Errores y registros sin claves ni datos personales.
- Claves en variables de entorno, con su nombre en `.env.example`.
- Una dependencia nueva se justifica: quién la mantiene, licencia y alternativa.

## Qué vigila la CI

Claves en el historial, dependencias con fallos conocidos, patrones inseguros en el código y saltos entre capas.
