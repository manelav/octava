import { Chess, type Move, type Square } from 'chess.js';

/** Una jugada posible y lo buena que es para quien mueve, en centésimas de peón. */
export interface Candidata {
  readonly jugada: string;
  readonly puntos: number;
}

export type Gusto = 'peones' | 'jaques' | 'caballos' | 'cambios' | 'desarrollo' | 'ataque' | 'finales' | 'ninguno';

/** Cómo juega un rival. Siempre con las reglas normales: solo cambia lo bien que elige. */
export interface Perfil {
  readonly profundidad: number;
  /** Cuánto se equivoca al valorar cada jugada, en centésimas de peón. */
  readonly despiste: number;
  readonly gusto: Gusto;
}

export const JEFES: readonly Perfil[] = [
  { profundidad: 2, despiste: 330, gusto: 'peones' },
  { profundidad: 3, despiste: 250, gusto: 'jaques' },
  { profundidad: 4, despiste: 190, gusto: 'caballos' },
  { profundidad: 4, despiste: 145, gusto: 'cambios' },
  { profundidad: 5, despiste: 110, gusto: 'desarrollo' },
  { profundidad: 6, despiste: 80, gusto: 'ataque' },
  { profundidad: 7, despiste: 55, gusto: 'finales' },
  { profundidad: 8, despiste: 30, gusto: 'ninguno' },
];

/** Cada victoria del modo infinito trae un rival mejor. Empieza hacia la mitad del camino y acaba en el motor entero. */
export function perfilInfinito(ronda: number): Perfil {
  const n = Math.max(1, ronda);
  return { profundidad: Math.min(16, 4 + Math.floor(n / 2)), despiste: Math.round(170 * 0.86 ** (n - 1)), gusto: JEFES[(n - 1) % JEFES.length]?.gusto ?? 'ninguno' };
}

const TOPE = 1000;
const FUERZA_DEL_GUSTO = 0.45;

const cerca = (a: string, b: string): boolean => Math.abs(a.charCodeAt(0) - b.charCodeAt(0)) <= 2 && Math.abs(a.charCodeAt(1) - b.charCodeAt(1)) <= 2;

function gusta(gusto: Gusto, j: Move, tablero: Chess): boolean {
  switch (gusto) {
    case 'peones':
      return j.piece === 'p';
    case 'jaques':
      return j.san.includes('+');
    case 'caballos':
      return j.piece === 'n';
    case 'cambios':
    case 'finales':
      return j.captured !== undefined && j.captured !== 'p';
    case 'desarrollo':
      return j.san.startsWith('O-O') || ((j.piece === 'n' || j.piece === 'b') && /[18]$/.test(j.from));
    case 'ataque': {
      const rey = tablero.findPiece({ type: 'k', color: j.color === 'w' ? 'b' : 'w' })[0];
      return rey !== undefined && j.piece !== 'k' && cerca(j.to, rey);
    }
    case 'ninguno':
      return false;
  }
}

/** Ruido con forma de campana: casi siempre pequeño, a veces grande. */
const campana = (azar: () => number): number => Math.sqrt(-2 * Math.log(1 - azar())) * Math.cos(2 * Math.PI * azar());

/** Elige como una persona de ese nivel: ve casi todo, pero valora mal algunas jugadas. */
export function elegirJugada(fen: string, candidatas: readonly Candidata[], perfil: Perfil, azar: () => number): string | undefined {
  const tablero = new Chess(fen);
  let mejor: { jugada: string; nota: number } | undefined;
  for (const c of candidatas) {
    const j = tablero.moves({ square: c.jugada.slice(0, 2) as Square, verbose: true }).find((m) => m.lan === c.jugada);
    if (!j) continue;
    const puntos = Math.max(-TOPE, Math.min(TOPE, c.puntos));
    const nota = puntos + perfil.despiste * (campana(azar) + (gusta(perfil.gusto, j, tablero) ? FUERZA_DEL_GUSTO : 0));
    if (!mejor || nota > mejor.nota) mejor = { jugada: c.jugada, nota };
  }
  return mejor?.jugada;
}
