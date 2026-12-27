import type { Mundo } from '../dominio/camino';
import type { Ejercicio } from '../dominio/ejercicio';
import datos from './mundos.json';

// Los genera herramientas/extraer-problemas.mjs a partir de la base de Lichess.
export const MUNDOS: readonly Mundo[] = (datos as Ejercicio[][]).map((ejercicios, i) => ({ numero: i + 1, ejercicios }));

/** Aparte, porque pesan: se cargan al abrir la práctica libre o el problema del día. */
export const cargarLibres = async (): Promise<readonly Ejercicio[]> => (await import('./libres.json')).default as Ejercicio[];
