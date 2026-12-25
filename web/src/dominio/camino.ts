export interface Mundo {
  readonly numero: number;
  /** Los ejercicios que hay que superar antes de retar al jefe. */
  readonly ejercicios: readonly string[];
}

export interface Progreso {
  readonly resueltos: readonly string[];
  readonly jefesVencidos: readonly number[];
}

export type EstadoMundo = 'superado' | 'entrenando' | 'jefe-listo' | 'cerrado';

export const PROGRESO_VACIO: Progreso = { resueltos: [], jefesVencidos: [] };

export const pendientes = (m: Mundo, p: Progreso): string[] => m.ejercicios.filter((e) => !p.resueltos.includes(e));

export function estadoMundo(m: Mundo, p: Progreso): EstadoMundo {
  if (p.jefesVencidos.includes(m.numero)) return 'superado';
  if (m.numero > 1 && !p.jefesVencidos.includes(m.numero - 1)) return 'cerrado';
  return m.ejercicios.length > 0 && pendientes(m, p).length === 0 ? 'jefe-listo' : 'entrenando';
}

export const anotarResuelto = (p: Progreso, id: string): Progreso => (p.resueltos.includes(id) ? p : { ...p, resueltos: [...p.resueltos, id] });
