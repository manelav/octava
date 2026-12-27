import { describe, expect, it } from 'vitest';
import { destinos, empezar, jugar, pista, turno, type Ejercicio } from './ejercicio';

const base = { id: 'x', previa: 'h7h8', nivel: 600, tema: 'mateIn2' };
const dos: Ejercicio = { ...base, fen: '7k/8/8/8/8/8/R7/1R5K w - - 0 1', solucion: ['b1b7', 'h8g8', 'a2a8'] };

describe('jugar', () => {
  it('acepta la solución y responde por el rival hasta resolverlo', () => {
    const uno = jugar(dos, empezar(dos), 'b1', 'b7');
    expect(uno).toMatchObject({ tipo: 'acierto', posicion: { paso: 2, resuelto: false, ultima: 'h8g8' } });
    if (uno.tipo !== 'acierto') return;
    expect(uno.posicion.fen).toMatch(/^6k1\//);
    expect(jugar(dos, uno.posicion, 'a2', 'a8')).toMatchObject({ posicion: { resuelto: true, ultima: 'a2a8' } });
  });
  it('distingue una jugada mala de una ilegal', () => {
    expect(jugar(dos, empezar(dos), 'a2', 'a3')).toEqual({ tipo: 'fallo', motivo: 'otra' });
    expect(jugar(dos, empezar(dos), 'a2', 'c3').tipo).toBe('ilegal');
  });
  it('avisa si dejas la pieza donde te la comen gratis, y solo entonces', () => {
    const e: Ejercicio = { ...base, fen: '3rk3/8/8/8/8/8/2B5/R3K3 w - - 0 1', solucion: ['a1a8'] };
    expect(jugar(e, empezar(e), 'a1', 'd1')).toEqual({ tipo: 'fallo', motivo: 'otra' });
    expect(jugar(e, empezar(e), 'c2', 'f5')).toEqual({ tipo: 'fallo', motivo: 'otra' });
    const f: Ejercicio = { ...base, fen: '3rk3/8/8/8/8/8/8/Q3K3 w - - 0 1', solucion: ['a1a8'] };
    expect(jugar(f, empezar(f), 'a1', 'd4')).toEqual({ tipo: 'fallo', motivo: 'regalada' });
  });
  it('acepta otro mate distinto al de la solución', () => {
    const e: Ejercicio = { ...base, fen: '7k/R7/1R6/8/8/8/8/1Q5K w - - 0 1', solucion: ['b6b8'] };
    expect(jugar(e, empezar(e), 'b1', 'h7').tipo).toBe('acierto');
  });
  it('no deja seguir cuando ya está resuelto', () => {
    expect(jugar(dos, { ...empezar(dos), paso: 3, resuelto: true }, 'b1', 'b7').tipo).toBe('ilegal');
  });
});

it('la pista enseña primero la pieza y luego la casilla', () => {
  const p = empezar(dos);
  expect([pista(dos, p, 0), pista(dos, p, 1), pista(dos, p, 2)]).toEqual([[], ['b1'], ['b1', 'b7']]);
  expect(pista(dos, { ...p, resuelto: true }, 1)).toEqual([]);
});

it('enseña solo los destinos legales, y una coronación una sola vez', () => {
  expect(destinos('4k3/8/8/8/8/8/4r3/4K3 w - - 0 1', 'e1').sort()).toEqual(['d1', 'e2', 'f1']);
  expect(destinos('8/P6k/8/8/8/8/8/K7 w - - 0 1', 'a7')).toEqual(['a8']);
});

it('sabe a quién le toca', () => {
  expect([turno(dos.fen), turno('4k3/8/8/8/8/8/8/4K3 b - - 0 1')]).toEqual(['w', 'b']);
});
