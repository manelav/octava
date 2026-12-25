/** Un problema que se falló y vuelve otro día. `vuelta` cuenta los repasos superados. */
export interface Repaso {
  readonly id: string;
  readonly vuelta: number;
  readonly toca: string;
}

export interface Progreso {
  readonly resueltos: readonly string[];
  readonly jefesVencidos: readonly number[];
  readonly nivel: number;
  readonly monedas: number;
  readonly repasos: readonly Repaso[];
  /** Último día en que se resolvió el problema del día. */
  readonly dia: string | null;
}

export const NIVEL_INICIAL = 600;
export const PROGRESO_VACIO: Progreso = { resueltos: [], jefesVencidos: [], nivel: NIVEL_INICIAL, monedas: 0, repasos: [], dia: null };
