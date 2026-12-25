import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { EJERCICIOS, MUNDOS } from '../contenido/mundos';
import { TEXTOS } from '../ui/textos';
import { PROGRESO_VACIO, anotarResuelto, estadoMundo, pendientes } from './camino';
import { destinos, empezar, jugar, type Ejercicio } from './ejercicio';

const dos: Ejercicio = { id: 'dos', fen: '7k/8/8/8/8/8/R7/1R5K w - - 0 1', solucion: ['b1b7', 'h8g8', 'a2a8'] };

describe('ejercicio', () => {
  it('acepta la solución y responde por el rival hasta resolverlo', () => {
    const uno = jugar(dos, empezar(dos), 'b1', 'b7');
    expect(uno).toMatchObject({ tipo: 'acierto', posicion: { paso: 2, resuelto: false } });
    if (uno.tipo !== 'acierto') return;
    expect(uno.posicion.fen).toMatch(/^6k1\//);
    expect(jugar(dos, uno.posicion, 'a2', 'a8')).toMatchObject({ posicion: { resuelto: true } });
  });
  it('distingue una jugada mala de una ilegal', () => {
    expect(jugar(dos, empezar(dos), 'a2', 'a3').tipo).toBe('fallo');
    expect(jugar(dos, empezar(dos), 'a2', 'c3').tipo).toBe('ilegal');
  });
  it('acepta otro mate distinto al de la solución', () => {
    const e: Ejercicio = { id: 'm', fen: '7k/R7/1R6/8/8/8/8/1Q5K w - - 0 1', solucion: ['b6b8'] };
    expect(jugar(e, empezar(e), 'b1', 'h7').tipo).toBe('acierto');
  });
  it('no deja seguir cuando ya está resuelto', () => {
    expect(jugar(dos, { fen: dos.fen, paso: 3, resuelto: true }, 'b1', 'b7').tipo).toBe('ilegal');
  });
  it('enseña solo los destinos legales', () => {
    expect(destinos('4k3/8/8/8/8/8/4r3/4K3 w - - 0 1', 'e1').sort()).toEqual(['d1', 'e2', 'f1']);
  });
});

describe('contenido', () => {
  it.each(EJERCICIOS)('$id se resuelve con jugadas legales y tiene textos', (e) => {
    const tablero = new Chess(e.fen);
    for (const j of e.solucion) tablero.move({ from: j.slice(0, 2), to: j.slice(2, 4) });
    for (const t of Object.values(TEXTOS)) expect(t.ejercicios[e.id]).toBeDefined();
  });
  it('cada mundo tiene nombre y jefe en los dos idiomas', () => {
    for (const t of Object.values(TEXTOS)) expect([t.mundos.length, t.jefes.length]).toEqual([MUNDOS.length, MUNDOS.length]);
  });
});

describe('camino', () => {
  const m1 = { numero: 1, ejercicios: ['a', 'b'] };
  const m2 = { numero: 2, ejercicios: ['c'] };
  it('el jefe se puede retar solo con todos los problemas superados', () => {
    let p = anotarResuelto(PROGRESO_VACIO, 'a');
    expect(estadoMundo(m1, p)).toBe('entrenando');
    p = anotarResuelto(p, 'b');
    expect(estadoMundo(m1, p)).toBe('jefe-listo');
    expect(pendientes(m1, p)).toEqual([]);
  });
  it('el mundo siguiente se abre al vencer al jefe, no antes', () => {
    expect(estadoMundo(m2, { resueltos: ['a', 'b', 'c'], jefesVencidos: [] })).toBe('cerrado');
    expect(estadoMundo(m2, { resueltos: [], jefesVencidos: [1] })).toBe('entrenando');
    expect(estadoMundo(m1, { resueltos: [], jefesVencidos: [1] })).toBe('superado');
  });
  it('un mundo sin problemas todavía no deja retar al jefe', () => {
    expect(estadoMundo({ numero: 1, ejercicios: [] }, PROGRESO_VACIO)).toBe('entrenando');
  });
  it('resolver dos veces lo mismo cuenta una', () => {
    const p = anotarResuelto(PROGRESO_VACIO, 'a');
    expect(anotarResuelto(p, 'a')).toBe(p);
  });
});
