import { expect, it } from 'vitest';
import { empezarLinea, jugarLinea, tuya } from '../dominio/apertura';
import { TEXTOS } from '../ui/textos';
import { APERTURAS } from './aperturas';

const LINEAS = APERTURAS.flatMap((a) => a.lineas);

it('hay tres aperturas de tres líneas, sin repetir', () => {
  expect(APERTURAS.map((a) => a.lineas.length)).toEqual([3, 3, 3]);
  expect(new Set(LINEAS.map((l) => l.id)).size).toBe(9);
  for (const a of APERTURAS) expect(new Set(a.lineas.map((l) => l.color)).size).toBe(1);
});

it.each(LINEAS)('la línea $id se puede jugar entera y explica cada jugada', (l) => {
  let p = empezarLinea(l);
  let mias = 0;
  while (!p.acabada) {
    const { jugada, idea } = tuya(l, p) ?? { jugada: '', idea: '' };
    for (const t of Object.values(TEXTOS)) expect(t.aperturas.ideas[idea], `${l.id}: ${jugada}`).toBeTruthy();
    const r = jugarLinea(l, p, jugada.slice(0, 2), jugada.slice(2, 4));
    if (r.tipo !== 'bien') throw new Error(`${l.id}: ${jugada}`);
    p = r.posicion;
    mias++;
  }
  expect(mias).toBe(l.ideas.length);
  expect(mias).toBeGreaterThanOrEqual(5);
});

it('todas tienen nombre y descripción en los dos idiomas', () => {
  for (const t of Object.values(TEXTOS)) {
    expect(APERTURAS.filter((a) => !t.aperturas.nombres[a.id])).toEqual([]);
    expect(LINEAS.filter((l) => !t.aperturas.lineas[l.id]?.nombre || !t.aperturas.lineas[l.id]?.cuando)).toEqual([]);
  }
});
