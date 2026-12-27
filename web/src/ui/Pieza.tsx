import { createContext, use } from 'react';
import type { Dibujo } from '../contenido/cosmeticos';

const BASE = 'M11 32h23v5H11z';
const CLASICO: Record<string, string> = {
  p: `M22.5 9a6 6 0 0 1 3.6 10.8c3.6 2 5.4 5.6 5.9 10.2H13c.5-4.6 2.3-8.2 5.900-10.200A6 6 0 0 1 22.5 9z${BASE}`,
  r: `M11 8h6v4h3V8h5v4h3V8h6v9l-4 3v10H15V20l-4-3z${BASE}`,
  b: `M22.5 5a3 3 0 0 1 2.2 5c4.6 3 7.3 7 7.3 11 0 3.6-2 6.4-5 8h-9c-3-1.6-5-4.4-5-8 0-4 2.700-8 7.300-11A3 3 0 0 1 22.5 5z${BASE}`,
  n: `M14 30c0-7 6-9 7-13-3 2-5 2.5-7 4.5-1.5 1.5-4 .5-4.5-1.5C9 17 13 12 16 9.500L16.500 5l4 2.500C28 8 34 15 34 30z${BASE}`,
  q: `M9 12l6 8 3-12 4.500 11L27 8l3 12 6-8-4 18H13zM9 8a2 2 0 1 0 .01 0zM18 4a2 2 0 1 0 .01 0zM27 4a2 2 0 1 0 .01 0zM36 8a2 2 0 1 0 .01 0z${BASE}`,
  k: `M20.500 4h4v3h3v4h-3v3.500c5-2 10 .5 10 5.500 0 4-3 7-5 10h-14c-2-3-5-6-5-10 0-5 5-7.500 10-5.500V11h-3V7h3z${BASE}`,
};

const PIE = 'M10 33h25v5H10z';
const GEOMETRICO: Record<string, string> = {
  p: `M22.5 7a6 6 0 1 0 .01 0zM22.5 19l8 12h-16z${PIE}`,
  r: `M12 9h7v5h7V9h7v22H12z${PIE}`,
  b: `M22.5 5l9 14-9 12-9-12z${PIE}`,
  n: `M13 31V17L27 6l6 8-8 5 7 12z${PIE}`,
  q: `M22.5 4l4 9 9-3-5 21h-16L9.5 10l9 3z${PIE}`,
  k: `M19.5 4h6v5h5v6h-5v4l6 12h-18l6-12v-4h-5V9h5z${PIE}`,
};

/** Convierte un dibujo de 11 por 11 en un trazo, juntando los cuadros seguidos de cada fila. */
const rejilla = (dibujo: string): string =>
  dibujo
    .split('|')
    .flatMap((fila, y) => [...fila.matchAll(/#+/g)].map((m) => `M${String(6 + m.index * 3)} ${String(5 + y * 3)}h${String(m[0].length * 3)}v3h-${String(m[0].length * 3)}z`))
    .join('');
const PIXEL: Record<string, string> = {
  p: rejilla('...........|....###....|...#####...|...#####...|....###....|...#####...|....###....|....###....|...#####...|..#######..|..#######..'),
  r: rejilla('...........|.##.###.##.|.#########.|..#######..|...#####...|...#####...|...#####...|...#####...|..#######..|.#########.|.#########.'),
  n: rejilla('....#......|...####....|..######...|.########..|.##.#####..|.....####..|....#####..|...#####...|..#######..|.#########.|.#########.'),
  b: rejilla('.....#.....|....###....|...##.##...|..###.###..|..##...##..|..###.###..|...#####...|....###....|...#####...|.#########.|.#########.'),
  q: rejilla('.#...#...#.|.#..###..#.|.##.###.##.|.#########.|..#######..|..#######..|...#####...|...#####...|..#######..|.#########.|.#########.'),
  k: rejilla('.....#.....|....###....|.....#.....|.###.#.###.|.#########.|.#########.|..#######..|...#####...|..#######..|.#########.|.#########.'),
};

const DIBUJOS: Record<Dibujo, Record<string, string>> = { clasico: CLASICO, geometrico: GEOMETRICO, pixel: PIXEL };

/** El dibujo que lleva puesto la persona. */
export const DibujoPuesto = createContext<Dibujo>('clasico');

export function Pieza({ tipo, clase, dibujo }: { tipo: string; clase: string; dibujo?: Dibujo }) {
  const puesto = use(DibujoPuesto);
  const cual = dibujo ?? puesto;
  const trazo = DIBUJOS[cual][tipo];
  return (
    <svg aria-hidden="true" viewBox="0 0 45 45" className={`pieza ${clase}`}>
      <path d={trazo} className={cual === 'pixel' ? 'contorno' : undefined} />
      {/* Encima y sin borde: así no se ven las juntas entre cuadros. */}
      {cual === 'pixel' && <path d={trazo} className="relleno" />}
    </svg>
  );
}
