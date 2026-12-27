import { describe, expect, it } from 'vitest';
import { aprender, empezarLinea, estadoLinea, jugarLinea, tocanHoy, tuya, type Linea } from './apertura';
import { PROGRESO_VACIO } from './progreso';

const blancas: Linea = { id: 'b', color: 'w', jugadas: ['e2e4', 'e7e5', 'g1f3', 'b8c6'], ideas: ['x', 'y'] };
const negras: Linea = { id: 'n', color: 'b', jugadas: ['e2e4', 'e7e5', 'g1f3', 'b8c6'], ideas: ['x', 'y'] };
const HOY = '2027-01-01';

describe('jugar una línea', () => {
  it('con blancas empiezas tú; con negras, el rival ya ha movido', () => {
    expect(empezarLinea(blancas)).toMatchObject({ paso: 0, acabada: false });
    const n = empezarLinea(negras);
    expect(n.paso).toBe(1);
    expect(n.fen).toContain('4P3');
  });
  it('la buena avanza y contesta el rival', () => {
    const r = jugarLinea(blancas, empezarLinea(blancas), 'e2', 'e4');
    expect(r).toMatchObject({ tipo: 'bien', posicion: { paso: 2, acabada: false } });
  });
  it('acaba con tu última jugada, haya o no respuesta', () => {
    const uno = jugarLinea(blancas, empezarLinea(blancas), 'e2', 'e4');
    if (uno.tipo !== 'bien') throw new Error('debía valer');
    expect(jugarLinea(blancas, uno.posicion, 'g1', 'f3')).toMatchObject({ posicion: { acabada: true } });
    const dos = jugarLinea(negras, empezarLinea(negras), 'e7', 'e5');
    if (dos.tipo !== 'bien') throw new Error('debía valer');
    expect(jugarLinea(negras, dos.posicion, 'b8', 'c6')).toMatchObject({ posicion: { acabada: true } });
  });
  it('distingue salirse de la línea de una jugada ilegal', () => {
    expect(jugarLinea(blancas, empezarLinea(blancas), 'd2', 'd4').tipo).toBe('otra');
    expect(jugarLinea(blancas, empezarLinea(blancas), 'e2', 'e5').tipo).toBe('ilegal');
  });
  it('sabe qué jugada tuya toca y su idea', () => {
    expect(tuya(blancas, empezarLinea(blancas))).toEqual({ jugada: 'e2e4', idea: 'x' });
    expect(tuya(negras, empezarLinea(negras))).toEqual({ jugada: 'e7e5', idea: 'x' });
    expect(tuya(negras, { ...empezarLinea(negras), paso: 3 })).toEqual({ jugada: 'b8c6', idea: 'y' });
  });
});

describe('aprender', () => {
  it('la primera vez sin fallos da 20 monedas y vuelve mañana', () => {
    const p = aprender(PROGRESO_VACIO, blancas, true, HOY);
    expect(p).toMatchObject({ monedas: 20, aperturas: [{ id: 'b', vuelta: 0, toca: '2027-01-02' }] });
    expect([estadoLinea(PROGRESO_VACIO, 'b', HOY), estadoLinea(p, 'b', HOY), estadoLinea(p, 'b', '2027-01-02')]).toEqual(['nueva', 'sabida', 'toca']);
  });
  it('con fallos, una línea nueva sigue siendo nueva', () => {
    expect(aprender(PROGRESO_VACIO, blancas, false, HOY)).toBe(PROGRESO_VACIO);
  });
  it('los repasos se espacian 1, 3, 7, 14 y 30 días, y se quedan en 30', () => {
    let p = aprender(PROGRESO_VACIO, blancas, true, HOY);
    const esperas: number[] = [];
    for (let i = 0; i < 6; i++) {
      const hoy = p.aperturas[0]?.toca ?? '';
      p = aprender(p, blancas, true, hoy);
      esperas.push((Date.parse(p.aperturas[0]?.toca ?? '') - Date.parse(hoy)) / 86_400_000);
    }
    expect(esperas).toEqual([3, 7, 14, 30, 30, 30]);
    expect(p.monedas).toBe(20);
  });
  it('fallar un repaso la trae mañana; repetirla antes de tiempo no la adelanta', () => {
    const p = { ...PROGRESO_VACIO, aperturas: [{ id: 'b', vuelta: 3, toca: HOY }] };
    expect(aprender(p, blancas, false, HOY).aperturas).toEqual([{ id: 'b', vuelta: 0, toca: '2027-01-02' }]);
    const lejos = { ...PROGRESO_VACIO, aperturas: [{ id: 'b', vuelta: 3, toca: '2027-01-09' }] };
    expect(aprender(lejos, blancas, true, HOY)).toBe(lejos);
    expect(aprender(lejos, blancas, false, HOY)).toBe(lejos);
  });
  it('cuenta las que tocan hoy', () => {
    const p = { ...PROGRESO_VACIO, aperturas: [{ id: 'b', vuelta: 0, toca: HOY }, { id: 'n', vuelta: 0, toca: '2027-01-05' }, { id: 'borrada', vuelta: 0, toca: HOY }] };
    expect(tocanHoy(p, [blancas, negras], HOY)).toBe(1);
  });
});
