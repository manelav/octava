export type Idioma = 'es' | 'en';

const es = {
  mundos: ['Primeros pasos', 'Mates en una', 'Ataques dobles', 'Clavadas', 'Tu primera apertura', 'Planes en el centro', 'Finales de peones', 'La octava fila'],
  jefes: ['Pau', 'Lola', 'Nuria', 'Blas', 'Greta', 'Teo', 'Inés', 'La Dama'],
  fila: (n: number) => `Estás en la fila ${n} de 8`,
  faltan: (n: number, jefe: string) => (n === 1 ? `Te falta 1 problema para retar a ${jefe}.` : `Te faltan ${n} problemas para retar a ${jefe}.`),
  listo: (jefe: string) => `Ya puedes retar a ${jefe}. Las partidas llegan en la próxima etapa.`,
  entrenar: 'Entrenar',
  repasar: 'Repasar los problemas',
  volver: 'Volver al camino',
  de: (a: number, b: number) => `${a} de ${b}`,
  siguiente: 'Siguiente',
  terminar: 'Ver el camino',
  toca: 'Toca una pieza y luego la casilla adonde va.',
  casi: 'Por ahí no. Vuelve a mirar el tablero.',
  ejercicios: {
    'dama-suelta': { titulo: 'Captura la pieza que nadie defiende', bien: 'La dama estaba sola. Antes de mover, mira siempre qué está sin defender.' },
    'mate-pasillo': { titulo: 'Da mate en una jugada', bien: 'Es el mate del pasillo: los propios peones del rey le cierran la salida.' },
    horquilla: { titulo: 'Ataca dos piezas con una sola jugada', bien: 'El caballo da jaque y amenaza la torre. El rey se mueve y tú la capturas.' },
  } as Record<string, { titulo: string; bien: string }>,
  piezas: { p: 'peón', n: 'caballo', b: 'alfil', r: 'torre', q: 'dama', k: 'rey' } as Record<string, string>,
  color: { w: 'blanco', b: 'negro' } as Record<string, string>,
  vacia: 'vacía',
  tablero: 'Tablero',
};

const en: typeof es = {
  mundos: ['First steps', 'Mate in one', 'Double attacks', 'Pins', 'Your first opening', 'Plans in the centre', 'Pawn endings', 'The eighth rank'],
  jefes: ['Pau', 'Lola', 'Nuria', 'Blas', 'Greta', 'Teo', 'Inés', 'The Queen'],
  fila: (n) => `You are on rank ${n} of 8`,
  faltan: (n, jefe) => (n === 1 ? `1 puzzle left before you can challenge ${jefe}.` : `${n} puzzles left before you can challenge ${jefe}.`),
  listo: (jefe) => `You can challenge ${jefe} now. Games arrive in the next stage.`,
  entrenar: 'Train',
  repasar: 'Review the puzzles',
  volver: 'Back to the path',
  de: (a, b) => `${a} of ${b}`,
  siguiente: 'Next',
  terminar: 'See the path',
  toca: 'Tap a piece, then the square it moves to.',
  casi: 'Not that one. Look at the board again.',
  ejercicios: {
    'dama-suelta': { titulo: 'Capture the undefended piece', bien: 'The queen was alone. Before you move, always look for undefended pieces.' },
    'mate-pasillo': { titulo: 'Give mate in one move', bien: 'This is the back-rank mate: the king is trapped by its own pawns.' },
    horquilla: { titulo: 'Attack two pieces with one move', bien: 'The knight gives check and attacks the rook. The king moves and you take it.' },
  },
  piezas: { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' },
  color: { w: 'white', b: 'black' },
  vacia: 'empty',
  tablero: 'Board',
};

export type Textos = typeof es;
export const TEXTOS: Record<Idioma, Textos> = { es, en };
export const idiomaInicial = (preferido: string): Idioma => (/^(es|ca|gl|eu)\b/i.test(preferido) ? 'es' : 'en');
