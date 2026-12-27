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
  return { profundidad: Math.min(14, 4 + Math.floor(n / 2)), despiste: Math.round(170 * 0.86 ** (n - 1)), gusto: JEFES[(n - 1) % JEFES.length]?.gusto ?? 'ninguno' };
}

const TOPE = 1000;
const MATE = 5000;
/** Con la partida ganada, hasta un principiante se concentra en rematar. */
const DESPISTE_AL_REMATAR = 0.12;
const POCAS_PIEZAS = 7;

/** Más jugadas de las que hay en cualquier posición normal. */
export const TODAS = 100;

/** Con pocas piezas hay que ver más lejos para encontrar el mate, y entonces basta con elegir entre las mejores. */
export function comoMira(fen: string, perfil: Perfil): { profundidad: number; variantes: number } {
  const piezas = (fen.split(' ')[0] ?? '').replace(/[^a-z]/gi, '').length;
  const final = piezas <= POCAS_PIEZAS;
  return { profundidad: final ? Math.max(perfil.profundidad, 12) : perfil.profundidad, variantes: perfil.despiste === 0 ? 1 : final ? 4 : TODAS };
}

/** Un mate vale más que cualquier ventaja, y cuanto más corto, más. El resto se acorta para que ninguna cifra enorme lo decida todo. */
function valorar(puntos: number): number {
  const signo = Math.sign(puntos);
  const n = Math.abs(puntos);
  if (n > MATE) return signo * (3000 - 20 * Math.min(50, 10_000 - n));
  return signo * (n <= TOPE ? n : TOPE + Math.min(500, (n - TOPE) / 10));
}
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
  const ganada = candidatas.some((c) => c.puntos >= TOPE);
  const despiste = perfil.despiste * (ganada ? DESPISTE_AL_REMATAR : 1);
  let mejor: { jugada: string; nota: number } | undefined;
  for (const c of candidatas) {
    const j = tablero.moves({ square: c.jugada.slice(0, 2) as Square, verbose: true }).find((m) => m.lan === c.jugada);
    if (!j) continue;
    const nota = valorar(c.puntos) + despiste * (campana(azar) + (gusta(perfil.gusto, j, tablero) ? FUERZA_DEL_GUSTO : 0));
    if (!mejor || nota > mejor.nota) mejor = { jugada: c.jugada, nota };
  }
  return mejor?.jugada;
}
