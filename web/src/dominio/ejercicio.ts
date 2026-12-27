import { Chess, type Color, type Square } from 'chess.js';

export interface Ejercicio {
  readonly id: string;
  /** Posición en la que te toca mover. */
  readonly fen: string;
  /** La jugada que acaba de hacer el rival, para señalarla. */
  readonly previa: string;
  /** Jugadas en formato origen-destino («b5c7»): las tuyas y las del rival, alternadas. */
  readonly solucion: readonly string[];
  /** Otras jugadas que también valen, en los problemas de una sola jugada. */
  readonly tambien?: readonly string[];
  readonly nivel: number;
  readonly tema: string;
}

export interface Posicion {
  readonly fen: string;
  readonly paso: number;
  readonly resuelto: boolean;
  /** Última jugada del rival o la tuya que lo resuelve. */
  readonly ultima: string;
}

/** «regalada»: la pieza que has movido se puede capturar gratis. */
export type MotivoFallo = 'regalada' | 'otra';

export type Resultado = { readonly tipo: 'ilegal' } | { readonly tipo: 'fallo'; readonly motivo: MotivoFallo } | { readonly tipo: 'acierto'; readonly posicion: Posicion };

export const empezar = (e: Ejercicio): Posicion => ({ fen: e.fen, paso: 0, resuelto: false, ultima: e.previa });

export const turno = (fen: string): Color => (fen.split(' ')[1] === 'b' ? 'b' : 'w');

export const destinos = (fen: string, casilla: string): string[] => [...new Set(new Chess(fen).moves({ square: casilla as Square, verbose: true }).map((j) => j.to))];

/** Lo que enseña cada pista: primero la pieza que hay que mover; después, también adónde. */
export function pista(e: Ejercicio, p: Posicion, numero: number): string[] {
  const jugada = e.solucion[p.paso];
  if (!jugada || p.resuelto || numero < 1) return [];
  return numero === 1 ? [jugada.slice(0, 2)] : [jugada.slice(0, 2), jugada.slice(2, 4)];
}

function mover(tablero: Chess, jugada: string): boolean {
  try {
    tablero.move({ from: jugada.slice(0, 2), to: jugada.slice(2, 4), promotion: jugada[4] ?? 'q' });
    return true;
  } catch {
    return false;
  }
}

function motivoDelFallo(tablero: Chess, casilla: string): MotivoFallo {
  const pieza = tablero.get(casilla as Square);
  if (!pieza || pieza.type === 'p' || pieza.type === 'k') return 'otra';
  const captura = tablero.moves({ verbose: true }).some((j) => j.to === casilla);
  return captura && tablero.attackers(casilla as Square, pieza.color).length === 0 ? 'regalada' : 'otra';
}

export function jugar(e: Ejercicio, p: Posicion, desde: string, hasta: string): Resultado {
  const tablero = new Chess(p.fen);
  if (p.resuelto || !mover(tablero, desde + hasta)) return { tipo: 'ilegal' };
  const esperada = e.solucion[p.paso];
  const final = p.paso === e.solucion.length - 1;
  // En la última jugada vale cualquier mate, aunque no sea el de la solución.
  const otra = final && (tablero.isCheckmate() || (e.tambien ?? []).some((j) => j.slice(0, 4) === desde + hasta));
  if (esperada?.slice(0, 4) !== desde + hasta && !otra) return { tipo: 'fallo', motivo: motivoDelFallo(tablero, hasta) };
  const respuesta = e.solucion[p.paso + 1];
  if (respuesta) mover(tablero, respuesta);
  const paso = p.paso + (respuesta ? 2 : 1);
  return { tipo: 'acierto', posicion: { fen: tablero.fen(), paso, resuelto: paso >= e.solucion.length, ultima: respuesta?.slice(0, 4) ?? desde + hasta } };
}
