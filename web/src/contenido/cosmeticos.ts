import type { Clase, Cosmetico, Rareza } from '../dominio/recompensas';

export type Dibujo = 'clasico' | 'geometrico' | 'pixel';

/**
 * Los colores, en este orden:
 * - tablero: casilla clara, casilla oscura
 * - fondo: claro, medio, casilla clara del camino, casilla media del camino
 * - piezas: blanca, borde de la blanca, negra, borde de la negra
 */
export interface Aspecto extends Cosmetico {
  readonly colores: readonly string[];
  readonly dibujo?: Dibujo;
}

const fila = (clase: Clase, rareza: Rareza, id: string, colores: string, extra: Partial<Aspecto> = {}): Aspecto => ({ id, clase, rareza, colores: colores.split(' ').map((c) => `#${c}`), ...extra });

export const COSMETICOS: readonly Aspecto[] = [
  fila('tablero', 'base', 'tablero-tinta', 'e9edf7 7c8fc4'),
  fila('tablero', 'comun', 'tablero-prado', 'eef3dc 6f9a5a'),
  fila('tablero', 'comun', 'tablero-nogal', 'f0dcc0 a9744a'),
  fila('tablero', 'comun', 'tablero-arena', 'fbf1d8 cfa45f'),
  fila('tablero', 'comun', 'tablero-niebla', 'eef0f2 8d99a6'),
  fila('tablero', 'comun', 'tablero-frambuesa', 'fbe6ec c4708c'),
  fila('tablero', 'raro', 'tablero-coral', 'ffe9df e07a5f'),
  fila('tablero', 'raro', 'tablero-laguna', 'def4f1 2f9c95'),
  fila('tablero', 'raro', 'tablero-uva', 'ece4fa 7d5bb5'),
  fila('tablero', 'legendario', 'tablero-dorado', 'fff3cf d99a12'),
  fila('tablero', 'botin', 'botin-pau', 'f4f0e6 8f9e6b', { jefe: 1 }),
  fila('tablero', 'botin', 'botin-nuria', 'e6f0fb 3f78b5', { jefe: 3 }),
  fila('tablero', 'botin', 'botin-greta', 'f9f3ea b0643c', { jefe: 5 }),

  fila('fondo', 'base', 'fondo-cielo', 'dce4f7 cbd6f1 edf1fb a9b9e4'),
  fila('fondo', 'comun', 'fondo-menta', 'dcf3e7 c6e8d6 eefaf4 9dd3b8'),
  fila('fondo', 'comun', 'fondo-melocoton', 'ffe8d9 fbd8c2 fff4ec f2b592'),
  fila('fondo', 'comun', 'fondo-lavanda', 'eae2fa ddd1f5 f5f0fd c3aeec'),
  fila('fondo', 'comun', 'fondo-limon', 'fdf6cf f7ebae fefbe8 e8d36e'),
  fila('fondo', 'comun', 'fondo-perla', 'eceef0 dee2e6 f7f8f9 bcc4cc'),
  fila('fondo', 'raro', 'fondo-chicle', 'ffdcec fbc6de fff0f7 f09ac0'),
  fila('fondo', 'raro', 'fondo-glaciar', 'd3f1f8 b8e5f0 ebf9fc 84cde0'),
  fila('fondo', 'raro', 'fondo-jade', 'cdeee0 afdfcb e6f8f0 7cc7a8'),
  fila('fondo', 'botin', 'botin-lola', 'ffe1d6 ffcbb8 fff1eb ff9f80', { jefe: 2 }),
  fila('fondo', 'botin', 'botin-blas', 'e8e4da d9d3c3 f5f3ed b8ae93', { jefe: 4 }),

  fila('piezas', 'base', 'piezas-tinta', 'ffffff 17213f 17213f ffffff'),
  fila('piezas', 'comun', 'piezas-marfil', 'fff6e0 4a2f1b 4a2f1b fff6e0'),
  fila('piezas', 'comun', 'piezas-bosque', 'f3f8ec 1e4028 1e4028 f3f8ec'),
  fila('piezas', 'comun', 'piezas-vino', 'fff0f3 5e1530 5e1530 fff0f3'),
  fila('piezas', 'comun', 'piezas-pizarra', 'f1f4f6 2d3a45 2d3a45 f1f4f6'),
  fila('piezas', 'comun', 'piezas-ciruela', 'f7f0fb 3e2158 3e2158 f7f0fb'),
  fila('piezas', 'raro', 'piezas-sol', 'ffd766 5a3400 5a3400 ffd766'),
  fila('piezas', 'raro', 'piezas-mar', 'bfeaf5 0b3954 0b3954 bfeaf5'),
  fila('piezas', 'raro', 'piezas-geranio', 'ffc9bd 6b1420 6b1420 ffc9bd'),
  fila('piezas', 'legendario', 'piezas-geometricas', 'ffffff 17213f 17213f ffffff', { dibujo: 'geometrico' }),
  fila('piezas', 'legendario', 'piezas-pixel', 'fffbe9 2b1f4b 2b1f4b fffbe9', { dibujo: 'pixel' }),
  fila('piezas', 'botin', 'botin-teo', 'ffe3d3 7a1f0f 7a1f0f ffe3d3', { jefe: 6 }),
  fila('piezas', 'botin', 'botin-ines', 'e2f5ea 0f4a3c 0f4a3c e2f5ea', { jefe: 7 }),
  fila('piezas', 'botin', 'botin-dama', 'ffe9a8 6b4300 26123f f6c945', { jefe: 8, dibujo: 'geometrico' }),
];

export const buscarAspecto = (id: string): Aspecto | undefined => COSMETICOS.find((c) => c.id === id);
