import type { Progreso } from './progreso';

export type Clase = 'tablero' | 'fondo' | 'piezas';
export type Rareza = 'base' | 'comun' | 'raro' | 'legendario' | 'botin';
type Sorteable = 'comun' | 'raro' | 'legendario';

export interface Cosmetico {
  readonly id: string;
  readonly clase: Clase;
  readonly rareza: Rareza;
  /** El mundo cuyo jefe lo suelta. */
  readonly jefe?: number;
}

export const PRECIO = 100;
const RARO_ASEGURADO = 10;
const LEGENDARIO_ASEGURADO = 20;
const PESOS = { comun: 0.7, raro: 0.25, legendario: 0.05 } as const;
const RAREZAS = ['comun', 'raro', 'legendario'] as const;

/** El botín se tiene por haber vencido a su jefe: no hace falta guardarlo aparte. */
export const posee = (p: Progreso, c: Cosmetico): boolean => c.rareza === 'base' || (c.jefe !== undefined ? p.jefesVencidos.includes(c.jefe) : p.cosmeticos.includes(c.id));

const faltan = (p: Progreso, catalogo: readonly Cosmetico[], r: Rareza): Cosmetico[] => catalogo.filter((c) => c.rareza === r && !posee(p, c));

/** Las que valen para la próxima tirada, de 0 a 1. Son las que se enseñan y las que se usan. */
export function probabilidades(p: Progreso, catalogo: readonly Cosmetico[]): Record<Sorteable, number> {
  const quedan = RAREZAS.filter((r) => faltan(p, catalogo, r).length > 0);
  const minimo = quedan.includes('legendario') && p.sinLegendario >= LEGENDARIO_ASEGURADO - 1 ? 2 : p.sinRaro >= RARO_ASEGURADO - 1 ? 1 : 0;
  const garantizadas = quedan.filter((r) => RAREZAS.indexOf(r) >= minimo);
  // Si ya no queda nada de lo garantizado, se sortea entre lo que quede.
  const entran = garantizadas.length > 0 ? garantizadas : quedan;
  const total = entran.reduce((s, r) => s + PESOS[r], 0);
  const parte = (r: Sorteable) => (entran.includes(r) ? PESOS[r] / total : 0);
  return { comun: parte('comun'), raro: parte('raro'), legendario: parte('legendario') };
}

/** Tiradas que faltan, como mucho, para cada garantía. Null si ya no queda nada de eso. */
export function garantias(p: Progreso, catalogo: readonly Cosmetico[]): { raro: number | null; legendario: number | null } {
  const quedan = (r: Sorteable) => faltan(p, catalogo, r).length > 0;
  return {
    raro: quedan('raro') || quedan('legendario') ? Math.max(1, RARO_ASEGURADO - p.sinRaro) : null,
    legendario: quedan('legendario') ? Math.max(1, LEGENDARIO_ASEGURADO - p.sinLegendario) : null,
  };
}

const elegir = <T>(lista: readonly T[], x: number): T | undefined => lista[Math.min(lista.length - 1, Math.floor(x * lista.length))];

/** Null si no hay monedas o ya no queda nada por ganar. */
export function tirar(p: Progreso, catalogo: readonly Cosmetico[], azar: () => number): { progreso: Progreso; premio: Cosmetico } | null {
  if (p.monedas < PRECIO) return null;
  const prob = probabilidades(p, catalogo);
  const entran = RAREZAS.filter((r) => prob[r] > 0);
  let resto = azar();
  const rareza = entran.find((r) => (resto -= prob[r]) < 0) ?? entran.at(-1);
  const premio = rareza && elegir(faltan(p, catalogo, rareza), azar());
  if (!premio) return null;
  return {
    premio,
    progreso: {
      ...p,
      monedas: p.monedas - PRECIO,
      cosmeticos: [...p.cosmeticos, premio.id],
      sinRaro: rareza === 'comun' ? p.sinRaro + 1 : 0,
      sinLegendario: rareza === 'legendario' ? 0 : p.sinLegendario + 1,
    },
  };
}

export const poner = (p: Progreso, c: Cosmetico): Progreso => (posee(p, c) ? { ...p, puestos: { ...p.puestos, [c.clase]: c.id } } : p);
