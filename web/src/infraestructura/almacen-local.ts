import type { AlmacenProgreso } from '../aplicacion/almacen';
import { PROGRESO_VACIO, type Progreso, type Repaso } from '../dominio/progreso';

const CLAVE = 'octava:progreso:1';

const lista = <T>(v: unknown, vale: (x: unknown) => x is T): T[] => (Array.isArray(v) ? v.filter(vale) : []);
const texto = (x: unknown): x is string => typeof x === 'string';
const entero = (x: unknown): x is number => Number.isSafeInteger(x) && (x as number) >= 0;
const fecha = (x: unknown): x is string => texto(x) && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(x));
const repaso = (x: unknown): x is Repaso => {
  const r = x as Partial<Repaso> | null;
  return typeof r === 'object' && r !== null && texto(r.id) && entero(r.vuelta) && fecha(r.toca);
};

export const almacenLocal: AlmacenProgreso = {
  leer(): Progreso {
    try {
      const d = JSON.parse(localStorage.getItem(CLAVE) ?? 'null') as Record<string, unknown> | null;
      if (!d || typeof d !== 'object') return PROGRESO_VACIO;
      return {
        resueltos: lista(d.resueltos, texto),
        jefesVencidos: lista(d.jefesVencidos, entero),
        nivel: entero(d.nivel) ? Math.min(2800, Math.max(300, d.nivel)) : PROGRESO_VACIO.nivel,
        monedas: entero(d.monedas) ? d.monedas : 0,
        repasos: lista(d.repasos, repaso),
        dia: fecha(d.dia) ? d.dia : null,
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
