import type { Ejercicio } from './ejercicio';
import type { Progreso } from './progreso';

export interface Mundo {
  readonly numero: number;
  /** Hay que superarlos todos antes de retar al jefe. */
  readonly ejercicios: readonly Ejercicio[];
}

export type EstadoMundo = 'superado' | 'entrenando' | 'derrota' | 'revancha' | 'jefe-listo' | 'cerrado';

export const pendientes = (m: Mundo, p: Progreso): Ejercicio[] => m.ejercicios.filter((e) => !p.resueltos.includes(e.id));

export function estadoMundo(m: Mundo, p: Progreso): EstadoMundo {
  if (p.jefesVencidos.includes(m.numero)) return 'superado';
  if (m.numero > 1 && !p.jefesVencidos.includes(m.numero - 1)) return 'cerrado';
  if (m.ejercicios.length === 0 || pendientes(m, p).length > 0) return 'entrenando';
  if (p.derrota) return 'derrota';
  return p.revancha.length > 0 ? 'revancha' : 'jefe-listo';
}

/** El primero sin superar. Undefined cuando ya se ha vencido a todos los jefes. */
export const mundoActual = (mundos: readonly Mundo[], p: Progreso): Mundo | undefined => mundos.find((m) => !p.jefesVencidos.includes(m.numero));
