import type { AlmacenProgreso } from '../aplicacion/almacen';
import { PROGRESO_VACIO, type Progreso } from '../dominio/camino';

const CLAVE = 'octava:progreso:1';

const lista = <T>(v: unknown, vale: (x: unknown) => x is T): T[] => (Array.isArray(v) ? v.filter(vale) : []);

export const almacenLocal: AlmacenProgreso = {
  leer(): Progreso {
    try {
      const d = JSON.parse(localStorage.getItem(CLAVE) ?? 'null') as Record<string, unknown> | null;
      if (!d || typeof d !== 'object') return PROGRESO_VACIO;
      return {
        resueltos: lista(d.resueltos, (x): x is string => typeof x === 'string'),
        jefesVencidos: lista(d.jefesVencidos, (x): x is number => typeof x === 'number'),
      };
    } catch {
      return PROGRESO_VACIO;
    }
  },
  guardar(p) {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(p));
    } catch {
      // Sin espacio o en modo privado: se puede seguir jugando, solo no se recuerda.
    }
  },
};
