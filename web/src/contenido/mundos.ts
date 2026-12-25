import type { Mundo } from '../dominio/camino';
import type { Ejercicio } from '../dominio/ejercicio';

// Contenido de muestra para la base. Los problemas de Lichess llegan en la etapa 1.
export const EJERCICIOS: readonly Ejercicio[] = [
  { id: 'dama-suelta', fen: '4k3/8/8/3q4/8/8/8/3RK3 w - - 0 1', solucion: ['d1d5'] },
  { id: 'mate-pasillo', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', solucion: ['d1d8'] },
  { id: 'horquilla', fen: 'r1b1k2r/pp3ppp/8/1N6/8/8/PP3PPP/R5K1 w kq - 0 1', solucion: ['b5c7'] },
];

export const MUNDOS: readonly Mundo[] = Array.from({ length: 8 }, (_, i) => ({ numero: i + 1, ejercicios: i === 0 ? EJERCICIOS.map((e) => e.id) : [] }));
