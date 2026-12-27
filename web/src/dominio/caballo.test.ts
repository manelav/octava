import { describe, expect, it } from 'vitest';
import { cobrarCaballo, empezarCaballo, saltar, saltos } from './caballo';
import { PROGRESO_VACIO } from './progreso';

const dados = (semilla: number) => () => {
  semilla = (semilla * 1_103_515_245 + 12_345) % 2_147_483_648;
  return semilla / 2_147_483_648;
};

describe('minijuego del caballo', () => {
  it('salta como un caballo', () => {
    expect(saltos('a1').sort()).toEqual(['b3', 'c2']);
    expect(saltos('d4')).toHaveLength(8);
  });
  it('empieza con cinco peones, ninguno en la casilla del caballo', () => {
    const j = empezarCaballo(dados(3));
    expect(new Set([j.caballo, ...j.peones]).size).toBe(6);
  });
  it('capturar suma uno y sale otro peón', () => {
    const j = { caballo: 'a1', peones: ['c2', 'h8'], capturas: 0 };
    const d = saltar(j, 'c2', dados(1));
    expect(d).toMatchObject({ caballo: 'c2', capturas: 1 });
    expect(d.peones).toHaveLength(2);
    expect(d.peones).not.toContain('c2');
    expect(saltar(j, 'b3', dados(1))).toEqual({ ...j, caballo: 'b3' });
    expect(saltar(j, 'h8', dados(1))).toBe(j);
  });
  it('siempre se puede seguir: los peones nunca se acaban ni se pisan', () => {
    const azar = dados(9);
    let j = empezarCaballo(azar);
    for (let i = 0; i < 300; i++) {
      const s = saltos(j.caballo);
      j = saltar(j, s.find((x) => j.peones.includes(x)) ?? s[Math.floor(azar() * s.length)] ?? '', azar);
      expect(new Set([j.caballo, ...j.peones]).size).toBe(6);
    }
    expect(j.capturas).toBeGreaterThan(0);
  });
  it('paga 2 por captura, 40 como mucho, una vez al día, y guarda el récord', () => {
    const uno = cobrarCaballo(PROGRESO_VACIO, 7, '2027-01-01');
    expect(uno).toMatchObject({ monedas: 14, caballo: { dia: '2027-01-01', record: 7 } });
    const dos = cobrarCaballo(uno, 30, '2027-01-01');
    expect(dos).toMatchObject({ monedas: 14, caballo: { record: 30 } });
    expect(cobrarCaballo(dos, 25, '2027-01-02')).toMatchObject({ monedas: 54, caballo: { record: 30 } });
  });
  it('una ronda sin capturas no gasta el premio del día', () => {
    expect(cobrarCaballo(PROGRESO_VACIO, 0, '2027-01-01')).toBe(PROGRESO_VACIO);
  });
});
