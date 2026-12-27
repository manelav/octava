import type { AlmacenProgreso } from '../aplicacion/almacen';
import { empezar, jugar, type Ejercicio } from '../dominio/ejercicio';
import { esValida, type Partida } from '../dominio/partida';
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

const objeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null;
const partida = (x: unknown): x is Partida =>
  objeto(x) &&
  (x.jefe === null || (entero(x.jefe) && x.jefe >= 1 && x.jefe <= 8)) &&
  entero(x.ronda) &&
  (x.color === 'w' || x.color === 'b') &&
  Array.isArray(x.jugadas) &&
  x.jugadas.every(texto) &&
  entero(x.pistas) &&
  x.pistas <= 2 &&
  entero(x.deshacer) &&
  x.deshacer <= 1 &&
  esValida(x as unknown as Partida);
const problema = (x: unknown): x is Ejercicio => {
  if (!objeto(x) || ![x.id, x.fen, x.previa, x.tema].every(texto) || !entero(x.nivel) || !Array.isArray(x.solucion) || !x.solucion.every(texto)) return false;
  const e = x as unknown as Ejercicio;
  const j = e.solucion[0] ?? '';
  try {
    return e.solucion.length === 1 && jugar(e, empezar(e), j.slice(0, 2), j.slice(2, 4)).tipo === 'acierto';
  } catch {
    return false;
  }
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
        partida: partida(d.partida) ? d.partida : null,
        derrota: partida(d.derrota) ? d.derrota : null,
        revancha: lista(d.revancha, problema),
        jugadas: entero(d.jugadas) ? d.jugadas : 0,
        seguidas: entero(d.seguidas) ? d.seguidas : 0,
        record: entero(d.record) ? d.record : 0,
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
