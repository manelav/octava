import type { Progreso } from '../dominio/progreso';

/** Dónde se guarda el progreso. Hoy, en el dispositivo; con cuenta, también en el servidor. */
export interface AlmacenProgreso {
  leer(): Progreso;
  guardar(p: Progreso): void;
}

/** La fecha de hoy donde está la persona, como AAAA-MM-DD. */
export type Hoy = () => string;
