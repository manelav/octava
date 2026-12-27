import { describe, expect, it } from 'vitest';
import { PROGRESO_VACIO, type Progreso } from './progreso';
import { practicar, rachaVisible } from './racha';

const tras = (...dias: string[]): Progreso => dias.reduce(practicar, PROGRESO_VACIO);
const seguidos = (n: number): Progreso => tras(...Array.from({ length: n }, (_, i) => `2027-01-${String(i + 1).padStart(2, '0')}`));

describe('racha', () => {
  it('sube una vez al día', () => {
    expect(tras('2026-12-31', '2026-12-31', '2027-01-01').racha).toMatchObject({ dias: 2, ultimo: '2027-01-01' });
  });
  it('un día saltado gasta un descanso y la racha sigue', () => {
    expect(tras('2027-01-01', '2027-01-03').racha).toEqual({ dias: 2, ultimo: '2027-01-03', descansos: 0 });
  });
  it('sin descansos suficientes, vuelve a 1 y no quita nada más', () => {
    expect(tras('2027-01-01', '2027-01-04').racha).toEqual({ dias: 1, ultimo: '2027-01-04', descansos: 1 });
  });
  it('se gana un descanso cada 7 días, y se guardan 2', () => {
    expect([seguidos(6), seguidos(7), seguidos(21)].map((p) => p.racha.descansos)).toEqual([1, 2, 2]);
  });
  it('si el reloj iba adelantado, sigue desde hoy sin sumar ni quedarse bloqueada', () => {
    const p = tras('2028-01-05', '2027-01-04');
    expect(p.racha).toMatchObject({ dias: 1, ultimo: '2027-01-04' });
    expect(practicar(p, '2027-01-05').racha.dias).toBe(2);
  });
  it('lo que se enseña es 0 cuando ya se ha perdido', () => {
    const p = tras('2027-01-01', '2027-01-02');
    expect([rachaVisible(p, '2027-01-02'), rachaVisible(p, '2027-01-03'), rachaVisible(p, '2027-01-04'), rachaVisible(p, '2027-01-05')]).toEqual([2, 2, 2, 0]);
    expect(rachaVisible(PROGRESO_VACIO, '2027-01-01')).toBe(0);
  });
});
