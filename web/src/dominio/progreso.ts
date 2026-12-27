import type { Ejercicio } from './ejercicio';
import type { Partida } from './partida';
import type { Clase } from './recompensas';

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
  /** La partida a medias, para seguirla al volver a abrir la app. */
  readonly partida: Partida | null;
  /** Una derrota contra un jefe que aún no se ha analizado. */
  readonly derrota: Partida | null;
  /** Problemas de tus errores que hay que resolver antes de repetir contra el jefe. */
  readonly revancha: readonly Ejercicio[];
  /** Partidas acabadas: decide con qué color te toca. */
  readonly jugadas: number;
  /** Rivales vencidos seguidos en el modo infinito, y tu récord. */
  readonly seguidas: number;
  readonly record: number;
  /** Lo ganado en tiradas. El botín de los jefes sale de `jefesVencidos`. */
  readonly cosmeticos: readonly string[];
  readonly puestos: Readonly<Record<Clase, string>>;
  /** Tiradas seguidas sin un raro o mejor, y sin un legendario. */
  readonly sinRaro: number;
  readonly sinLegendario: number;
  readonly racha: { readonly dias: number; readonly ultimo: string | null; readonly descansos: number };
  /** Minijuego: último día con premio y récord de capturas. */
  readonly caballo: { readonly dia: string | null; readonly record: number };
  /** Líneas de apertura sabidas y cuándo toca repasarlas. */
  readonly aperturas: readonly Repaso[];
}

export const NIVEL_INICIAL = 600;
export const PROGRESO_VACIO: Progreso = {
  resueltos: [],
  jefesVencidos: [],
  nivel: NIVEL_INICIAL,
  monedas: 0,
  repasos: [],
  dia: null,
  partida: null,
  derrota: null,
  revancha: [],
  jugadas: 0,
  seguidas: 0,
  record: 0,
  cosmeticos: [],
  puestos: { tablero: 'tablero-tinta', fondo: 'fondo-cielo', piezas: 'piezas-tinta' },
  sinRaro: 0,
  sinLegendario: 0,
  racha: { dias: 0, ultimo: null, descansos: 1 },
  caballo: { dia: null, record: 0 },
  aperturas: [],
};
