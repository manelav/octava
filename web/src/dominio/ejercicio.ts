import { Chess, type Square } from 'chess.js';

export interface Ejercicio {
  readonly id: string;
  readonly fen: string;
  /** Jugadas en formato origen-destino («b5c7»): las tuyas y las del rival, alternadas. */
  readonly solucion: readonly string[];
}

export interface Posicion {
  readonly fen: string;
  readonly paso: number;
  readonly resuelto: boolean;
}

export type Resultado = { readonly tipo: 'ilegal' | 'fallo' } | { readonly tipo: 'acierto'; readonly posicion: Posicion };

export const empezar = (e: Ejercicio): Posicion => ({ fen: e.fen, paso: 0, resuelto: false });

export const destinos = (fen: string, casilla: string): string[] => new Chess(fen).moves({ square: casilla as Square, verbose: true }).map((j) => j.to);

function mover(tablero: Chess, jugada: string): boolean {
  try {
    tablero.move({ from: jugada.slice(0, 2), to: jugada.slice(2, 4), promotion: jugada[4] ?? 'q' });
    return true;
  } catch {
    return false;
  }
}

export function jugar(e: Ejercicio, p: Posicion, desde: string, hasta: string): Resultado {
  const tablero = new Chess(p.fen);
  if (p.resuelto || !mover(tablero, desde + hasta)) return { tipo: 'ilegal' };
  const esperada = e.solucion[p.paso];
  // Cualquier mate vale en la última jugada, aunque no sea el de la solución.
  const ultima = p.paso === e.solucion.length - 1;
  if (esperada?.slice(0, 4) !== desde + hasta && !(ultima && tablero.isCheckmate())) return { tipo: 'fallo' };
  const respuesta = e.solucion[p.paso + 1];
  if (respuesta) mover(tablero, respuesta);
  const paso = p.paso + (respuesta ? 2 : 1);
  return { tipo: 'acierto', posicion: { fen: tablero.fen(), paso, resuelto: paso >= e.solucion.length } };
}
