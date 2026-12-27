import { describe, expect, it } from 'vitest';
import { PROGRESO_VACIO, type Progreso } from './progreso';
import { PRECIO, garantias, poner, posee, probabilidades, tirar, type Cosmetico, type Rareza } from './recompensas';

const c = (id: string, rareza: Rareza, extra: Partial<Cosmetico> = {}): Cosmetico => ({ id, rareza, clase: 'tablero', ...extra });
const CATALOGO = [c('base', 'base'), ...['a', 'b', 'd'].map((x) => c(x, 'comun')), c('r1', 'raro'), c('r2', 'raro'), c('l1', 'legendario'), c('botin1', 'botin', { jefe: 1 })];
const rico = (p: Partial<Progreso> = {}): Progreso => ({ ...PROGRESO_VACIO, monedas: 10_000, ...p });
const dados = (semilla: number) => () => {
  semilla = (semilla * 1_103_515_245 + 12_345) % 2_147_483_648;
  return semilla / 2_147_483_648;
};

describe('tirar', () => {
  it('cuesta 100 y da algo que no se tenía', () => {
    const r = tirar(rico({ monedas: 130 }), CATALOGO, () => 0);
    expect(r?.progreso).toMatchObject({ monedas: 130 - PRECIO, cosmeticos: [r?.premio.id] });
  });
  it('sin monedas o sin nada que ganar, no tira', () => {
    expect(tirar(rico({ monedas: 99 }), CATALOGO, () => 0)).toBeNull();
    expect(tirar(rico({ cosmeticos: ['a', 'b', 'd', 'r1', 'r2', 'l1'] }), CATALOGO, () => 0)).toBeNull();
  });
  it('vacía el catálogo sin repetir y sin dar nunca el botín de un jefe', () => {
    const azar = dados(5);
    let p = rico();
    for (let i = 0; i < 6; i++) p = tirar(p, CATALOGO, azar)?.progreso ?? p;
    expect([...p.cosmeticos].sort()).toEqual(['a', 'b', 'd', 'l1', 'r1', 'r2']);
  });
  it.each([0, 0.999, 1])('aguanta los extremos del azar: %d', (x) => {
    expect(tirar(rico(), CATALOGO, () => x)?.premio).toBeDefined();
  });
});

describe('probabilidades', () => {
  it('son 70, 25 y 5 al empezar', () => {
    expect(probabilidades(rico(), CATALOGO)).toEqual({ comun: 0.7, raro: 0.25, legendario: 0.05 });
  });
  it('lo que se agota se reparte, y siempre suman 1', () => {
    const p = probabilidades(rico({ cosmeticos: ['a', 'b', 'd'] }), CATALOGO);
    expect(p.comun).toBe(0);
    expect(p.raro).toBeCloseTo(0.25 / 0.3);
    expect(p.comun + p.raro + p.legendario).toBeCloseTo(1);
    expect(probabilidades(rico({ cosmeticos: ['a', 'b', 'd', 'r1', 'r2', 'l1'] }), CATALOGO)).toEqual({ comun: 0, raro: 0, legendario: 0 });
  });
  it('aseguran un raro a la décima y un legendario a la vigésima', () => {
    expect(probabilidades(rico({ sinRaro: 9 }), CATALOGO)).toMatchObject({ comun: 0 });
    expect(probabilidades(rico({ sinRaro: 9, sinLegendario: 19 }), CATALOGO)).toEqual({ comun: 0, raro: 0, legendario: 1 });
  });
  it('sin legendarios por ganar, la garantía del raro sigue en pie', () => {
    expect(probabilidades(rico({ cosmeticos: ['l1'], sinRaro: 9, sinLegendario: 19 }), CATALOGO)).toEqual({ comun: 0, raro: 1, legendario: 0 });
  });
  it('no se promete lo que ya no puede salir', () => {
    expect(garantias(rico({ sinRaro: 3, sinLegendario: 12 }), CATALOGO)).toEqual({ raro: 7, legendario: 8 });
    expect(garantias(rico({ cosmeticos: ['l1'], sinRaro: 3 }), CATALOGO)).toEqual({ raro: 7, legendario: null });
    expect(garantias(rico({ cosmeticos: ['l1', 'r1', 'r2'] }), CATALOGO)).toEqual({ raro: null, legendario: null });
  });
  it('son las que se usan de verdad', () => {
    const azar = dados(11);
    const cuenta = { comun: 0, raro: 0, legendario: 0, base: 0, botin: 0 };
    for (let i = 0; i < 4000; i++) cuenta[tirar(rico(), CATALOGO, azar)?.premio.rareza ?? 'base']++;
    expect(cuenta.comun / 4000).toBeCloseTo(0.7, 1);
    expect(cuenta.legendario / 4000).toBeGreaterThan(0.035);
    expect(cuenta.legendario / 4000).toBeLessThan(0.065);
  });
  it('las garantías vuelven a empezar al salir uno', () => {
    expect(tirar(rico({ sinRaro: 9, sinLegendario: 12 }), CATALOGO, () => 0)?.progreso).toMatchObject({ sinRaro: 0, sinLegendario: 13 });
    expect(tirar(rico({ sinRaro: 3, sinLegendario: 19 }), CATALOGO, () => 0)?.progreso).toMatchObject({ sinRaro: 0, sinLegendario: 0 });
    expect(tirar(rico({ sinRaro: 3, sinLegendario: 3 }), CATALOGO, () => 0)?.progreso).toMatchObject({ sinRaro: 4, sinLegendario: 4 });
  });
});

describe('poner', () => {
  const de = (id: string) => CATALOGO.find((x) => x.id === id) ?? c('x', 'comun');
  it('solo lo que se tiene; el botín, si se ha vencido a su jefe', () => {
    expect(poner(rico({ cosmeticos: ['a'] }), de('a')).puestos.tablero).toBe('a');
    const p = rico();
    expect(poner(p, de('a'))).toBe(p);
    expect([posee(p, de('base')), posee(p, de('botin1')), posee(rico({ jefesVencidos: [1] }), de('botin1'))]).toEqual([true, false, true]);
  });
});
