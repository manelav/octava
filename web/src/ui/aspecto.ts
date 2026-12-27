import type { CSSProperties } from 'react';
import { COSMETICOS, buscarAspecto, type Aspecto } from '../contenido/cosmeticos';
import type { Progreso } from '../dominio/progreso';
import { posee, type Clase } from '../dominio/recompensas';

const VARIABLES: Record<Clase, readonly string[]> = {
  tablero: ['--casilla-clara', '--casilla-oscura'],
  fondo: ['--cielo', '--cielo-2', '--escaque-claro', '--escaque'],
  piezas: ['--blanca', '--blanca-borde', '--negra', '--negra-borde'],
};

export const variablesDe = (a: Aspecto): CSSProperties => Object.fromEntries(VARIABLES[a.clase].map((v, i) => [v, a.colores[i]]));

/** Lo que lleva puesto. Si lo guardado no existe o no es suyo, lo de serie. */
export function puesto(p: Progreso, clase: Clase): Aspecto {
  const elegido = buscarAspecto(p.puestos[clase]);
  const deSerie = COSMETICOS.find((c) => c.clase === clase && c.rareza === 'base');
  if (elegido?.clase === clase && posee(p, elegido)) return elegido;
  if (!deSerie) throw new Error(`Falta el aspecto de serie de ${clase}`);
  return deSerie;
}
