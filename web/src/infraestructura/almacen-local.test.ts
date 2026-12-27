import { describe, expect, it, vi } from 'vitest';
import { PROGRESO_VACIO, type Progreso } from '../dominio/progreso';
import { almacenLocal } from './almacen-local';
import { hoyLocal } from './reloj';

const poner = (d: unknown) => {
  localStorage.setItem('octava:progreso:1', typeof d === 'string' ? d : JSON.stringify(d));
};

describe('almacén local', () => {
  it('devuelve lo que guardó', () => {
    const p: Progreso = {
      resueltos: ['a'],
      jefesVencidos: [1],
      nivel: 720,
      monedas: 43,
      repasos: [{ id: 'a', vuelta: 1, toca: '2027-01-04' }],
      dia: '2026-12-31',
      partida: { jefe: 2, ronda: 0, color: 'b', jugadas: ['e2e4', 'e7e5'], pistas: 1, deshacer: 0 },
      derrota: { jefe: 1, ronda: 0, color: 'w', jugadas: ['e2e4'], pistas: 0, deshacer: 0 },
      revancha: [{ id: 'tuyo-1', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', previa: '', solucion: ['e2e4'], tambien: ['d2d4'], nivel: 700, tema: 'tuyo' }],
      jugadas: 4,
      seguidas: 0,
      record: 2,
      cosmeticos: ['tablero-prado'],
      puestos: { tablero: 'tablero-prado', fondo: 'fondo-cielo', piezas: 'piezas-tinta' },
      sinRaro: 4,
      sinLegendario: 9,
      racha: { dias: 3, ultimo: '2026-12-31', descansos: 2 },
      caballo: { dia: '2026-12-31', record: 12 },
      aperturas: [{ id: 'e4-pastor', vuelta: 2, toca: '2027-01-07' }],
    };
    almacenLocal.guardar(p);
    expect(almacenLocal.leer()).toEqual(p);
  });
  it.each(['{roto', '7', '{"resueltos":"a"}'])('aguanta datos estropeados: %s', (d) => {
    poner(d);
    expect(almacenLocal.leer()).toEqual(PROGRESO_VACIO);
  });
  it('conserva el progreso guardado por la primera versión', () => {
    poner({ resueltos: ['a'], jefesVencidos: [] });
    expect(almacenLocal.leer()).toEqual({ ...PROGRESO_VACIO, resueltos: ['a'] });
  });
  it('descarta lo que no tiene sentido y salva el resto', () => {
    poner({ resueltos: ['a', 3], jefesVencidos: [1, 'x'], nivel: 99999, monedas: -5, repasos: [null, { id: 'a' }, { id: 'b', vuelta: 0, toca: '2027-99-99' }], dia: 'ayer' });
    expect(almacenLocal.leer()).toEqual({ ...PROGRESO_VACIO, resueltos: ['a'], jefesVencidos: [1], nivel: 2800 });
  });
  it.each([
    { jefe: 1, ronda: 0, color: 'w', jugadas: ['e2e5'], pistas: 1, deshacer: 1 },
    { jefe: 9, ronda: 0, color: 'w', jugadas: [], pistas: 1, deshacer: 1 },
    { jefe: 1, ronda: 0, color: 'w', jugadas: [], pistas: 99, deshacer: 1 },
    'x',
  ])('no abre una partida estropeada: %j', (partida) => {
    poner({ partida });
    expect(almacenLocal.leer().partida).toBeNull();
  });
  it('tira los problemas de revancha que no se pueden resolver', () => {
    const e = { id: 'x', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', previa: '', nivel: 600, tema: 'tuyo' };
    poner({ revancha: [{ ...e, solucion: ['e2e5'] }, { ...e, fen: 'nada', solucion: ['e2e4'] }, null] });
    expect(almacenLocal.leer().revancha).toEqual([]);
  });
  it('sigue funcionando si el navegador no deja guardar', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('lleno');
    });
    expect(() => {
      almacenLocal.guardar(PROGRESO_VACIO);
    }).not.toThrow();
  });
});

it('la fecha es la de aquí, no la de Londres', () => {
  vi.useFakeTimers({ now: new Date(2027, 0, 5, 0, 30) });
  expect(hoyLocal()).toBe('2027-01-05');
  vi.useRealTimers();
});
