import type { Ejercicio } from './ejercicio';
import type { Progreso, Repaso } from './progreso';

export type Modo = 'mundo' | 'libre' | 'dia' | 'repaso';

const ESPERA = [1, 3, 7] as const;
const PREMIO = { normal: { limpio: 10, sucio: 3 }, dia: { limpio: 30, sucio: 10 } } as const;
const NIVEL_MIN = 300;
const NIVEL_MAX = 2800;
const PASO_NIVEL = 32;

const dias = (fecha: string): number => Math.floor(Date.parse(`${fecha}T00:00:00Z`) / 86_400_000);
export const sumarDias = (fecha: string, n: number): string => new Date((dias(fecha) + n) * 86_400_000).toISOString().slice(0, 10);

/** Sube al acertar y baja al fallar, más cuanto más sorprenda el resultado. */
export function nuevoNivel(nivel: number, problema: number, limpio: boolean): number {
  const esperado = 1 / (1 + 10 ** ((problema - nivel) / 400));
  return Math.min(NIVEL_MAX, Math.max(NIVEL_MIN, Math.round(nivel + PASO_NIVEL * ((limpio ? 1 : 0) - esperado))));
}

function programar(repasos: readonly Repaso[], id: string, modo: Modo, limpio: boolean, hoy: string): readonly Repaso[] {
  const previo = repasos.find((r) => r.id === id);
  if (!previo && limpio) return repasos;
  const otros = repasos.filter((r) => r.id !== id);
  // Acertar fuera de su repaso no adelanta el calendario.
  if (previo && limpio && modo !== 'repaso') return repasos;
  const vuelta = limpio && previo ? previo.vuelta + 1 : 0;
  const espera = ESPERA[vuelta];
  return espera === undefined ? otros : [...otros, { id, vuelta, toca: sumarDias(hoy, espera) }];
}

/** Lo que cambia al resolver un problema. `limpio`: a la primera y sin pistas. */
export function anotar(p: Progreso, e: Ejercicio, modo: Modo, limpio: boolean, hoy: string): Progreso {
  const nuevo = !p.resueltos.includes(e.id);
  const premio = PREMIO[modo === 'dia' ? 'dia' : 'normal'][limpio ? 'limpio' : 'sucio'];
  const cobra = modo === 'dia' ? p.dia !== hoy : nuevo && modo !== 'repaso';
  return {
    ...p,
    resueltos: nuevo ? [...p.resueltos, e.id] : p.resueltos,
    nivel: nuevo ? nuevoNivel(p.nivel, e.nivel, limpio) : p.nivel,
    monedas: p.monedas + (cobra ? premio : 0),
    repasos: programar(p.repasos, e.id, modo, limpio, hoy),
    dia: modo === 'dia' ? hoy : p.dia,
  };
}

export const paraHoy = (p: Progreso, hoy: string): string[] => p.repasos.filter((r) => r.toca <= hoy).map((r) => r.id);

/** El mismo para todo el mundo. Salta de un tema a otro en vez de seguir el orden de nivel. */
export function problemaDelDia(todos: readonly Ejercicio[], hoy: string): Ejercicio | undefined {
  const aptos = todos.filter((e) => e.nivel >= 700 && e.nivel < 1200);
  const salto = 227; // Primo: recorre todos antes de repetir.
  return aptos[(dias(hoy) * salto) % aptos.length];
}

/** Uno sin resolver de tu nivel. `azar` va de 0 a 1 para poder probarlo. */
export function siguienteLibre(todos: readonly Ejercicio[], p: Progreso, azar: number): Ejercicio | undefined {
  const hechos = new Set(p.resueltos);
  const cerca = todos
    .filter((e) => !hechos.has(e.id))
    .sort((a, b) => Math.abs(a.nivel - p.nivel) - Math.abs(b.nivel - p.nivel))
    .slice(0, 12);
  return cerca[Math.min(cerca.length - 1, Math.floor(azar * cerca.length))];
}
