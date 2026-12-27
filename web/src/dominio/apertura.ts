import { Chess } from 'chess.js';
import { sumarDias } from './fechas';
import type { Progreso, Repaso } from './progreso';

export interface Linea {
  readonly id: string;
  /** Con qué color la juegas. */
  readonly color: 'w' | 'b';
  /** Formato origen-destino, las dos partes alternadas. */
  readonly jugadas: readonly string[];
  /** Clave de la explicación de cada jugada tuya, en orden. */
  readonly ideas: readonly string[];
}

export interface PosicionLinea {
  readonly fen: string;
  /** Cuántas jugadas van, de los dos. */
  readonly paso: number;
  readonly acabada: boolean;
}

export type ResultadoLinea = { readonly tipo: 'ilegal' } | { readonly tipo: 'otra' } | { readonly tipo: 'bien'; readonly posicion: PosicionLinea };

export const PREMIO_LINEA = 20;
const ESPERA = [1, 3, 7, 14, 30] as const;

const esMia = (l: Linea, paso: number): boolean => (paso % 2 === 0) === (l.color === 'w');

/** Pasa de la notación de los libros («Nf3») a origen-destino («g1f3»). */
export function desdeNotacion(texto: string): string[] {
  const t = new Chess();
  return texto.split(' ').map((j) => t.move(j).lan);
}

function posicionEn(l: Linea, paso: number): PosicionLinea {
  const t = new Chess();
  for (const j of l.jugadas.slice(0, paso)) t.move(j);
  return { fen: t.fen(), paso, acabada: !l.jugadas.some((_, i) => i >= paso && esMia(l, i)) };
}

/** La posición antes de la jugada número `paso`. */
export const fenAntes = (l: Linea, paso: number): string => posicionEn(l, paso).fen;

export const empezarLinea = (l: Linea): PosicionLinea => posicionEn(l, esMia(l, 0) ? 0 : 1);

/** La jugada que te toca y la clave de su idea. Null si la línea ha acabado. */
export function tuya(l: Linea, p: PosicionLinea): { jugada: string; idea: string } | null {
  const jugada = l.jugadas[p.paso];
  if (!jugada || p.acabada) return null;
  return { jugada, idea: l.ideas[Math.floor(p.paso / 2)] ?? '' };
}

export function jugarLinea(l: Linea, p: PosicionLinea, desde: string, hasta: string): ResultadoLinea {
  if (p.acabada || !new Chess(p.fen).moves({ verbose: true }).some((j) => j.from === desde && j.to === hasta)) return { tipo: 'ilegal' };
  if (l.jugadas[p.paso]?.slice(0, 4) !== desde + hasta) return { tipo: 'otra' };
  const conRespuesta = p.paso + 2 <= l.jugadas.length ? p.paso + 2 : p.paso + 1;
  return { tipo: 'bien', posicion: posicionEn(l, conRespuesta) };
}

export type EstadoLinea = 'nueva' | 'toca' | 'sabida';

const repasoDe = (p: Progreso, id: string): Repaso | undefined => p.aperturas.find((r) => r.id === id);

export function estadoLinea(p: Progreso, id: string, hoy: string): EstadoLinea {
  const r = repasoDe(p, id);
  if (!r) return 'nueva';
  return r.toca <= hoy ? 'toca' : 'sabida';
}

/** Apunta una pasada sin ayuda. Solo cuenta la primera vez y cuando toca repaso. */
export function aprender(p: Progreso, l: Linea, limpia: boolean, hoy: string): Progreso {
  const previo = repasoDe(p, l.id);
  if (previo ? previo.toca > hoy : !limpia) return p;
  const vuelta = previo && limpia ? Math.min(previo.vuelta + 1, ESPERA.length - 1) : 0;
  return {
    ...p,
    monedas: p.monedas + (previo ? 0 : PREMIO_LINEA),
    aperturas: [...p.aperturas.filter((r) => r.id !== l.id), { id: l.id, vuelta, toca: sumarDias(hoy, ESPERA[vuelta] ?? 30) }],
  };
}

export const tocanHoy = (p: Progreso, lineas: readonly Linea[], hoy: string): number => lineas.filter((l) => estadoLinea(p, l.id, hoy) === 'toca').length;
