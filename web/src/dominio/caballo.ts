import type { Progreso } from './progreso';

export interface JuegoCaballo {
  readonly caballo: string;
  readonly peones: readonly string[];
  readonly capturas: number;
}

export const SEGUNDOS = 60;
const PEONES = 5;
const POR_CAPTURA = 2;
const TOPE = 40;

const CASILLAS = Array.from({ length: 64 }, (_, i) => `${'abcdefgh'[i % 8] ?? ''}${String(Math.floor(i / 8) + 1)}`);

export const saltos = (desde: string): string[] =>
  CASILLAS.filter((c) => {
    const x = Math.abs(c.charCodeAt(0) - desde.charCodeAt(0));
    const y = Math.abs(c.charCodeAt(1) - desde.charCodeAt(1));
    return x * y === 2;
  });

function libre(ocupadas: readonly string[], azar: () => number): string {
  const libres = CASILLAS.filter((c) => !ocupadas.includes(c));
  return libres[Math.min(libres.length - 1, Math.floor(azar() * libres.length))] ?? '';
}

export function empezarCaballo(azar: () => number): JuegoCaballo {
  const caballo = 'd4';
  const peones: string[] = [];
  while (peones.length < PEONES) peones.push(libre([caballo, ...peones], azar));
  return { caballo, peones, capturas: 0 };
}

export function saltar(j: JuegoCaballo, hasta: string, azar: () => number): JuegoCaballo {
  if (!saltos(j.caballo).includes(hasta)) return j;
  if (!j.peones.includes(hasta)) return { ...j, caballo: hasta };
  const quedan = j.peones.filter((c) => c !== hasta);
  return { caballo: hasta, peones: [...quedan, libre([hasta, ...quedan], azar)], capturas: j.capturas + 1 };
}

/** Paga la primera ronda del día. Las demás son por el récord. */
export function cobrarCaballo(p: Progreso, capturas: number, hoy: string): Progreso {
  if (capturas < 1) return p;
  const paga = p.caballo.dia !== hoy;
  return { ...p, monedas: p.monedas + (paga ? Math.min(TOPE, capturas * POR_CAPTURA) : 0), caballo: { dia: hoy, record: Math.max(p.caballo.record, capturas) } };
}
