import { Chess } from 'chess.js';
import { expect, it } from 'vitest';
import type { Ejercicio } from '../dominio/ejercicio';
import { empezar, jugar } from '../dominio/ejercicio';
import { TEXTOS } from '../ui/textos';
import { MUNDOS, cargarLibres } from './mundos';

/** Juega el problema entero por el mismo camino que la app. */
const seResuelve = (e: Ejercicio): boolean => {
  let p = empezar(e);
  while (!p.resuelto) {
    const j = e.solucion[p.paso] ?? '';
    const r = jugar(e, p, j.slice(0, 2), j.slice(2, 4));
    if (r.tipo !== 'acierto') return false;
    p = r.posicion;
  }
  return true;
};

it('hay ocho mundos de diez problemas, de menos a más nivel', () => {
  expect(MUNDOS.map((m) => m.ejercicios.length)).toEqual(Array(8).fill(10));
  for (const m of MUNDOS) expect(m.ejercicios.map((e) => e.nivel)).toEqual(m.ejercicios.map((e) => e.nivel).sort((a, b) => a - b));
});

it('todos los problemas se pueden resolver, no se repiten y tienen explicación', async () => {
  const todos = [...MUNDOS.flatMap((m) => m.ejercicios), ...(await cargarLibres())];
  expect(todos.filter((e) => !seResuelve(e)).map((e) => e.id)).toEqual([]);
  expect(new Set(todos.map((e) => e.id)).size).toBe(todos.length);
  for (const t of Object.values(TEXTOS)) expect(todos.filter((e) => !t.ideas[e.tema]).map((e) => e.tema)).toEqual([]);
}, 60_000);

it('los del mundo de mates acaban en mate', () => {
  for (const e of MUNDOS[1]?.ejercicios ?? []) {
    const tablero = new Chess(e.fen);
    tablero.move({ from: e.solucion[0]?.slice(0, 2) ?? '', to: e.solucion[0]?.slice(2, 4) ?? '', promotion: 'q' });
    expect(tablero.isCheckmate()).toBe(true);
  }
});

it('cada mundo tiene nombre, jefe y título en los dos idiomas', () => {
  for (const t of Object.values(TEXTOS)) {
    expect([t.mundos.length, t.jefes.length]).toEqual([MUNDOS.length, MUNDOS.length]);
    for (const m of MUNDOS) expect(t.titulos[m.ejercicios[0]?.tema ?? '']).toBeDefined();
  }
});
