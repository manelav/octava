import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { JEFES, comoMira, elegirJugada, perfilInfinito, type Gusto } from './rival';

const INICIO = new Chess().fen();
/** Azar repetible. */
const dados = (semilla: number) => () => {
  semilla = (semilla * 1_103_515_245 + 12_345) % 2_147_483_648;
  return semilla / 2_147_483_648;
};
const veces = (fen: string, candidatas: { jugada: string; puntos: number }[], despiste: number, gusto: Gusto, jugada: string) => {
  const azar = dados(7);
  let n = 0;
  for (let i = 0; i < 400; i++) if (elegirJugada(fen, candidatas, { profundidad: 1, despiste, gusto }, azar) === jugada) n++;
  return n / 400;
};

describe('elegirJugada', () => {
  const buenaYMala = [{ jugada: 'e2e4', puntos: 50 }, { jugada: 'a2a4', puntos: -250 }];
  it('sin despiste juega siempre lo mejor; con más despiste, falla más', () => {
    expect(veces(INICIO, buenaYMala, 0, 'ninguno', 'e2e4')).toBe(1);
    const poco = veces(INICIO, buenaYMala, 150, 'ninguno', 'e2e4');
    const mucho = veces(INICIO, buenaYMala, 330, 'ninguno', 'e2e4');
    expect(poco).toBeGreaterThan(mucho);
    expect(mucho).toBeGreaterThan(0.6);
  });
  it.each<[Gusto, string, string, string]>([
    ['peones', INICIO, 'e2e4', 'g1f3'],
    ['caballos', INICIO, 'g1f3', 'e2e4'],
    ['desarrollo', INICIO, 'g1f3', 'e2e4'],
    ['jaques', '4k3/8/8/8/8/8/8/Q3K3 w - - 0 1', 'a1a4', 'a1b1'],
    ['cambios', '4k3/8/8/3r4/8/8/8/3RK3 w - - 0 1', 'd1d5', 'd1c1'],
    ['finales', '4k3/8/8/3r4/8/8/8/3RK3 w - - 0 1', 'd1d5', 'd1c1'],
    ['ataque', '6k1/8/8/8/8/8/8/Q3K3 w - - 0 1', 'a1h8', 'a1b1'],
  ])('a igualdad, el gusto «%s» se nota', (gusto, fen, suya, otra) => {
    expect(veces(fen, [{ jugada: suya, puntos: 0 }, { jugada: otra, puntos: 0 }], 100, gusto, suya)).toBeGreaterThan(0.55);
  });
  it('con el mate en la mano, La Dama lo da y prefiere el más corto', () => {
    const fen = '7k/8/5K2/8/8/8/8/Q7 w - - 0 1';
    const dama = JEFES[7];
    if (!dama) throw new Error('Falta La Dama');
    const azar = dados(3);
    const opciones = [{ jugada: 'a1a2', puntos: 5000 }, { jugada: 'a1a8', puntos: 9990 }, { jugada: 'a1h1', puntos: 9999 }, { jugada: 'a1b1', puntos: 4000 }];
    let n = 0;
    for (let i = 0; i < 100; i++) if (elegirJugada(fen, opciones, dama, azar) === 'a1h1') n++;
    expect(n).toBeGreaterThan(95);
  });
  it('mira más lejos cuando quedan pocas piezas', () => {
    const pau = { profundidad: 2, despiste: 330, gusto: 'peones' } as const;
    const final = '7k/8/5K2/8/8/8/8/Q7 w - - 0 1';
    expect(comoMira(INICIO, pau)).toEqual({ profundidad: 2, variantes: 100 });
    expect(comoMira(final, pau)).toEqual({ profundidad: 12, variantes: 4 });
    expect(comoMira(final, { ...pau, despiste: 0 }).variantes).toBe(1);
  });
  it('nunca inventa: ignora lo ilegal y no elige si no hay nada', () => {
    expect(elegirJugada(INICIO, [{ jugada: 'e2e5', puntos: 900 }, { jugada: 'e2e4', puntos: 0 }], { profundidad: 1, despiste: 0, gusto: 'ninguno' }, dados(1))).toBe('e2e4');
    expect(elegirJugada(INICIO, [], { profundidad: 1, despiste: 0, gusto: 'ninguno' }, dados(1))).toBeUndefined();
  });
});

it('cada jefe se despista menos que el anterior', () => {
  expect(JEFES).toHaveLength(8);
  expect(JEFES.map((j) => j.despiste)).toEqual(JEFES.map((j) => j.despiste).sort((a, b) => b - a));
});

it('el modo infinito nunca deja de subir hasta el motor entero', () => {
  const rondas = [1, 2, 5, 10, 20, 40].map(perfilInfinito);
  for (const [i, r] of rondas.entries()) if (i > 0) expect(r.despiste).toBeLessThan(rondas[i - 1]?.despiste ?? 0);
  expect(perfilInfinito(40)).toMatchObject({ despiste: 0, profundidad: 14 });
});
