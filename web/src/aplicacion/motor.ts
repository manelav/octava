import type { Candidata } from '../dominio/rival';

export interface Motor {
  /** De mejor a peor para quien mueve. `variantes` es cuántas jugadas distintas devuelve como mucho. */
  analizar: (fen: string, profundidad: number, variantes: number) => Promise<readonly Candidata[]>;
}
