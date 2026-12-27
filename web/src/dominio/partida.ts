import { Chess } from 'chess.js';
import type { Ejercicio } from './ejercicio';
import { TODAS, type Candidata } from './rival';

/** `jefe` es el número de mundo; en el modo infinito es null y `ronda` cuenta los rivales. */
export interface Partida {
  readonly jefe: number | null;
  readonly ronda: number;
  readonly color: 'w' | 'b';
  /** Jugadas en formato origen-destino, con la pieza si corona: «e7e8q». */
  readonly jugadas: readonly string[];
  readonly pistas: number;
  readonly deshacer: number;
}

export type Desenlace = 'sigue' | 'ganas' | 'pierdes' | 'tablas';

export const ULTIMO_JEFE = 8;

export function nuevaPartida(jefe: number | null, ronda: number, color: 'w' | 'b'): Partida {
  const ayuda = jefe !== ULTIMO_JEFE;
  return { jefe, ronda, color, jugadas: [], pistas: ayuda ? 2 : 0, deshacer: ayuda ? 1 : 0 };
}

const partes = (j: string) => ({ from: j.slice(0, 2), to: j.slice(2, 4), ...(j[4] ? { promotion: j[4] } : {}) });

/** Rehace la partida entera: hace falta para las tablas por repetición. */
function tableroDe(jugadas: readonly string[]): Chess {
  const t = new Chess();
  for (const j of jugadas) t.move(partes(j));
  return t;
}

export const esValida = (p: Partida): boolean => {
  try {
    tableroDe(p.jugadas);
    return true;
  } catch {
    return false;
  }
};

export const fenDe = (p: Partida): string => tableroDe(p.jugadas).fen();

export function desenlace(p: Partida): Desenlace {
  const t = tableroDe(p.jugadas);
  if (t.isCheckmate()) return t.turn() === p.color ? 'pierdes' : 'ganas';
  return t.isDraw() ? 'tablas' : 'sigue';
}

export const sinUltima = (p: Partida): Partida => ({ ...p, jugadas: p.jugadas.slice(0, -1) });

export const estaEnJaque = (fen: string): boolean => new Chess(fen).isCheck();

export const esTuTurno = (p: Partida): boolean => (p.jugadas.length % 2 === 0 ? 'w' : 'b') === p.color;

/** Null si no es legal. */
export function mover(p: Partida, jugada: string): Partida | null {
  const nueva = { ...p, jugadas: [...p.jugadas, jugada] };
  return esValida(nueva) ? nueva : null;
}

export function pideCoronar(fen: string, desde: string, hasta: string): boolean {
  return new Chess(fen).moves({ verbose: true }).some((j) => j.from === desde && j.to === hasta && j.promotion !== undefined);
}

export const puedeDeshacer = (p: Partida): boolean => p.deshacer > 0 && esTuTurno(p) && p.jugadas.length >= 2;

/** Quita tu última jugada y la respuesta del rival. */
export const deshacer = (p: Partida): Partida => (puedeDeshacer(p) ? { ...p, jugadas: p.jugadas.slice(0, -2), deshacer: p.deshacer - 1 } : p);

/** Una jugada contada para quien aún no lee la notación. */
export interface Descripcion {
  readonly pieza: string;
  readonly hasta: string;
  readonly captura: boolean;
  readonly enroque: boolean;
  /** La pieza en la que se convierte el peón. */
  readonly corona?: string;
}

export function describir(fen: string, jugada: string): Descripcion {
  const j = new Chess(fen).move(partes(jugada));
  return { pieza: j.piece, hasta: j.to, captura: j.captured !== undefined, enroque: j.san.startsWith('O-O'), ...(j.promotion ? { corona: j.promotion } : {}) };
}

/** Por qué dolió: se explica con reglas, no con un modelo de lenguaje. */
export type Motivo = 'mate-permitido' | 'mate-perdido' | 'pieza-regalada' | 'captura-perdida' | 'otro';

export interface Fallo {
  /** Número de jugada, como se cuenta en ajedrez. */
  readonly numero: number;
  readonly fen: string;
  readonly previa: string;
  readonly jugada: string;
  readonly mejor: string;
  /** Otras jugadas casi igual de buenas. */
  readonly tambien: readonly string[];
  readonly perdida: number;
  readonly motivo: Motivo;
}

export interface Analizador {
  (fen: string, variantes: number): Promise<readonly Candidata[]>;
}

const TOPE = 1000;
const MATE = 5000;
const ERROR = 150;
/** Por debajo de esto la partida ya estaba perdida: no enseña nada señalar más fallos. */
const PERDIDA = -700;
const CASI_IGUAL = 60;
const CUANTOS = 3;

const acotar = (n: number): number => Math.max(-TOPE, Math.min(TOPE, n));

function motivo(fen: string, jugada: string, mejor: string, antes: number, despues: number): Motivo {
  if (antes > MATE) return 'mate-perdido';
  if (despues < -MATE) return 'mate-permitido';
  const t = new Chess(fen);
  const hecha = t.move(partes(jugada));
  if (hecha.piece !== 'p' && hecha.piece !== 'k' && t.moves({ verbose: true }).some((j) => j.to === hecha.to) && t.attackers(hecha.to, hecha.color).length === 0) return 'pieza-regalada';
  return new Chess(fen).move(partes(mejor)).captured ? 'captura-perdida' : 'otro';
}

/** La app corona siempre dama en los problemas, así que los que piden otra pieza no sirven. */
const conDama = (j: string): boolean => (j[4] ?? 'q') === 'q';

/** Busca tus tres errores que más costaron. `alAvanzar` recibe de 0 a 1. */
export async function buscarErrores(p: Partida, analizar: Analizador, alAvanzar: (parte: number) => void): Promise<Fallo[]> {
  const t = new Chess();
  const errores: Fallo[] = [];
  const mias = p.jugadas.filter((_, i) => (i % 2 === 0) === (p.color === 'w')).length;
  let vistas = 0;
  for (const [i, jugada] of p.jugadas.entries()) {
    const mia = (i % 2 === 0) === (p.color === 'w');
    const fen = t.fen();
    t.move(partes(jugada));
    if (!mia) continue;
    const [mejor] = await analizar(fen, 1);
    if (mejor && mejor.jugada !== jugada && conDama(mejor.jugada) && mejor.puntos > PERDIDA) {
      const respuesta = t.isGameOver() ? [] : await analizar(t.fen(), 1);
      const despues = t.isCheckmate() ? MATE * 2 : -(respuesta[0]?.puntos ?? 0);
      const perdida = acotar(mejor.puntos) - acotar(despues);
      if (perdida >= ERROR) {
        errores.push({ numero: Math.floor(i / 2) + 1, fen, previa: p.jugadas[i - 1]?.slice(0, 4) ?? '', jugada, mejor: mejor.jugada, tambien: [], perdida, motivo: motivo(fen, jugada, mejor.jugada, mejor.puntos, despues) });
      }
    }
    alAvanzar(++vistas / mias);
  }
  // Si se pasó por alto lo mismo varias veces, cuenta una: la que más costó.
  const peores = errores.sort((a, b) => b.perdida - a.perdida);
  const elegidos = peores.filter((e, i) => peores.findIndex((x) => x.mejor === e.mejor) === i).slice(0, CUANTOS);
  // Solo en los elegidos se miran todas las jugadas, para no rechazar en la revancha una igual de buena.
  const completos: Fallo[] = [];
  for (const e of elegidos) {
    const todas = await analizar(e.fen, TODAS);
    const suya = todas.find((o) => o.jugada === e.mejor)?.puntos ?? todas[0]?.puntos ?? 0;
    completos.push({ ...e, tambien: todas.flatMap((o) => (o.jugada !== e.mejor && o.jugada !== e.jugada && conDama(o.jugada) && acotar(suya) - acotar(o.puntos) <= CASI_IGUAL ? [o.jugada] : [])) });
  }
  return completos.sort((a, b) => a.numero - b.numero);
}

/** Cada error se convierte en un problema: esta vez hay que encontrar la buena. */
export const comoProblemas = (errores: readonly Fallo[], nivel: number): Ejercicio[] =>
  errores.map((e) => ({ id: `tuyo-${e.fen}`, fen: e.fen, previa: e.previa, solucion: [e.mejor], tambien: e.tambien, nivel, tema: 'tuyo' }));
