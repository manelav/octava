import type { Ejercicio } from './ejercicio';
import type { Progreso } from './progreso';

export interface Mundo {
  readonly numero: number;
  /** Hay que superarlos todos antes de retar al jefe. */
  readonly ejercicios: readonly Ejercicio[];
}

export type EstadoMundo = 'superado' | 'entrenando' | 'jefe-listo' | 'cerrado';

export const pendientes = (m: Mundo, p: Progreso): Ejercicio[] => m.ejercicios.filter((e) => !p.resueltos.includes(e.id));

export function estadoMundo(m: Mundo, p: Progreso): EstadoMundo {
  if (p.jefesVencidos.includes(m.numero)) return 'superado';
  if (m.numero > 1 && !p.jefesVencidos.includes(m.numero - 1)) return 'cerrado';
  return m.ejercicios.length > 0 && pendientes(m, p).length === 0 ? 'jefe-listo' : 'entrenando';
}
