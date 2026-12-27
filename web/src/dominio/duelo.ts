import type { Ejercicio } from './ejercicio';
import { nuevaPartida, type Desenlace, type Partida } from './partida';
import type { Progreso } from './progreso';

export const PREMIO_JEFE = 200;

/** Se alternan los colores para aprender los dos lados. */
const colorQueToca = (p: Progreso): 'w' | 'b' => (p.jugadas % 2 === 0 ? 'w' : 'b');

/** Sigue la partida a medias si es contra el mismo rival; si no, empieza otra. */
export function abrirDuelo(p: Progreso, jefe: number | null): Progreso {
  if (p.partida && p.partida.jefe === jefe) return p;
  return { ...p, partida: nuevaPartida(jefe, jefe === null ? p.seguidas + 1 : 0, colorQueToca(p)) };
}

export const guardarJugada = (p: Progreso, partida: Partida): Progreso => ({ ...p, partida });

/** Lo que cambia al acabar. Unas tablas no vencen al jefe, pero tampoco obligan a preparar la revancha. */
export function cerrarDuelo(p: Progreso, partida: Partida, fin: Exclude<Desenlace, 'sigue'>): Progreso {
  const base = { ...p, partida: null, jugadas: p.jugadas + 1 };
  if (partida.jefe === null) {
    if (fin === 'tablas') return base;
    const seguidas = fin === 'ganas' ? p.seguidas + 1 : 0;
    return { ...base, seguidas, record: Math.max(p.record, seguidas) };
  }
  // Se guarda para analizarla aunque se cierre la app: de ella salen los problemas de la revancha.
  if (fin === 'pierdes') return { ...base, derrota: partida };
  if (fin === 'tablas' || p.jefesVencidos.includes(partida.jefe)) return base;
  return { ...base, jefesVencidos: [...p.jefesVencidos, partida.jefe], monedas: p.monedas + PREMIO_JEFE };
}

export const prepararRevancha = (p: Progreso, problemas: readonly Ejercicio[]): Progreso => ({ ...p, derrota: null, revancha: problemas });

export const superarRevancha = (p: Progreso, e: Ejercicio): Progreso => ({ ...p, revancha: p.revancha.filter((x) => x.id !== e.id) });
