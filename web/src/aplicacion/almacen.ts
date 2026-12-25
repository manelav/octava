import type { Progreso } from '../dominio/camino';

/** Dónde se guarda el progreso. Hoy, en el dispositivo; con cuenta, también en el servidor. */
export interface AlmacenProgreso {
  leer(): Progreso;
  guardar(p: Progreso): void;
}
