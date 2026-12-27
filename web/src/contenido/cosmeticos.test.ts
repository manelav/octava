import { describe, expect, it } from 'vitest';
import { JEFES } from '../dominio/rival';
import { TEXTOS } from '../ui/textos';
import { COSMETICOS } from './cosmeticos';

const luz = (hex: string): number => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a: string, b: string): number => {
  const [x = 0, y = 0] = [luz(a), luz(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
const TINTA = '#17213f';

describe('catálogo', () => {
  it('tiene 27 premios de tirada, uno por jefe y uno de partida por clase, sin repetir', () => {
    const cuantos = (r: string) => COSMETICOS.filter((c) => c.rareza === r).length;
    expect([cuantos('comun'), cuantos('raro'), cuantos('legendario'), cuantos('botin'), cuantos('base')]).toEqual([15, 9, 3, 8, 3]);
    expect(new Set(COSMETICOS.map((c) => c.id)).size).toBe(COSMETICOS.length);
    expect(COSMETICOS.flatMap((c) => c.jefe ?? []).sort()).toEqual(JEFES.map((_, i) => i + 1));
  });
  it('todos tienen nombre en los dos idiomas', () => {
    for (const t of Object.values(TEXTOS)) expect(COSMETICOS.filter((c) => !t.cosmeticos[c.id]).map((c) => c.id)).toEqual([]);
  });
});

describe('se ven bien', () => {
  const de = (clase: string) => COSMETICOS.filter((c) => c.clase === clase);
  it.each(de('fondo'))('el texto se lee sobre el fondo $id', ({ colores }) => {
    for (const c of colores.slice(0, 4)) expect(contraste(c, TINTA)).toBeGreaterThanOrEqual(4.5);
  });
  it.each(de('tablero'))('las casillas de $id se distinguen y se leen sus coordenadas', ({ colores: [clara = '', oscura = ''] }) => {
    expect(contraste(oscura, TINTA)).toBeGreaterThanOrEqual(4.5);
    expect(contraste(clara, oscura)).toBeGreaterThanOrEqual(1.8);
  });
  it.each(de('piezas'))('en $id se distingue un bando del otro y cada pieza de su borde', ({ colores: [blanca = '', bordeBlanca = '', negra = '', bordeNegra = ''] }) => {
    expect(contraste(blanca, negra)).toBeGreaterThanOrEqual(3);
    expect(contraste(blanca, bordeBlanca)).toBeGreaterThanOrEqual(3);
    expect(contraste(negra, bordeNegra)).toBeGreaterThanOrEqual(3);
  });
});
