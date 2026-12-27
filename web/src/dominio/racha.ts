import { enDias } from './fechas';
import type { Progreso } from './progreso';

const CADA = 7;
const DESCANSOS_MAX = 2;

const saltados = (p: Progreso, hoy: string): number => (p.racha.ultimo === null ? 0 : enDias(hoy) - enDias(p.racha.ultimo) - 1);

/** Apunta que hoy se ha practicado. Los días saltados gastan descansos; si no alcanzan, la racha empieza de nuevo. */
export function practicar(p: Progreso, hoy: string): Progreso {
  const { ultimo, dias, descansos } = p.racha;
  const faltas = saltados(p, hoy);
  if (ultimo === hoy) return p;
  // El reloj iba adelantado y se ha corregido: se sigue desde hoy, sin sumar.
  if (faltas < 0) return { ...p, racha: { ...p.racha, ultimo: hoy } };
  if (ultimo === null || faltas > descansos) return { ...p, racha: { dias: 1, ultimo: hoy, descansos } };
  const nuevos = dias + 1;
  const ganado = nuevos % CADA === 0 ? 1 : 0;
  return { ...p, racha: { dias: nuevos, ultimo: hoy, descansos: Math.min(DESCANSOS_MAX, descansos - faltas + ganado) } };
}

/** Lo que se enseña hoy: 0 si ya no se puede salvar. */
export const rachaVisible = (p: Progreso, hoy: string): number => (saltados(p, hoy) > p.racha.descansos ? 0 : p.racha.dias);
