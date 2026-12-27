import { describe, expect, it } from 'vitest';
import { estadoMundo, mundoActual } from './camino';
import { abrirDuelo, cerrarDuelo, guardarJugada, prepararRevancha, superarRevancha } from './duelo';
import type { Ejercicio } from './ejercicio';
import { nuevaPartida } from './partida';
import { PROGRESO_VACIO } from './progreso';

const ej: Ejercicio = { id: 'a', nivel: 600, fen: '', previa: '', solucion: ['e2e4'], tema: 'tuyo' };
const contra = (jefe: number | null, ronda = 0) => nuevaPartida(jefe, ronda, 'w');

describe('duelo', () => {
  it('ganar da 200 monedas una vez y abre el mundo siguiente', () => {
    const p = cerrarDuelo(PROGRESO_VACIO, contra(1), 'ganas');
    expect(p).toMatchObject({ jefesVencidos: [1], monedas: 200, partida: null });
    expect(cerrarDuelo(p, contra(1), 'ganas')).toMatchObject({ jefesVencidos: [1], monedas: 200 });
    expect(mundoActual([{ numero: 1, ejercicios: [ej] }, { numero: 2, ejercicios: [ej] }], p)?.numero).toBe(2);
  });
  it('perder o empatar no lo vence, y solo perder deja algo por analizar', () => {
    for (const fin of ['pierdes', 'tablas'] as const) expect(cerrarDuelo(PROGRESO_VACIO, contra(1), fin)).toMatchObject({ jefesVencidos: [], monedas: 0, jugadas: 1, derrota: fin === 'pierdes' ? contra(1) : null });
  });
  it('sigue la partida a medias y alterna los colores', () => {
    const uno = abrirDuelo(PROGRESO_VACIO, 1);
    expect(uno.partida?.color).toBe('w');
    const jugada = guardarJugada(uno, { ...contra(1), jugadas: ['e2e4'] });
    expect(abrirDuelo(jugada, 1)).toBe(jugada);
    expect(abrirDuelo(cerrarDuelo(jugada, contra(1), 'pierdes'), 1).partida).toMatchObject({ color: 'b', jugadas: [] });
  });
  it('tras perder hay que resolver los propios errores antes de volver', () => {
    const mundo = { numero: 1, ejercicios: [ej] };
    const derrotado = cerrarDuelo({ ...PROGRESO_VACIO, resueltos: ['a'] }, contra(1), 'pierdes');
    expect(estadoMundo(mundo, derrotado)).toBe('derrota');
    expect(estadoMundo(mundo, prepararRevancha(derrotado, []))).toBe('jefe-listo');
    const p = prepararRevancha(derrotado, [ej, { ...ej, id: 'b' }]);
    expect(estadoMundo(mundo, p)).toBe('revancha');
    const casi = superarRevancha(p, ej);
    expect(casi.revancha.map((e) => e.id)).toEqual(['b']);
    expect(estadoMundo(mundo, superarRevancha(casi, { ...ej, id: 'b' }))).toBe('jefe-listo');
  });
});

describe('modo infinito', () => {
  it('cada victoria trae otro rival y perder acaba la racha, pero guarda el récord', () => {
    let p = cerrarDuelo({ ...PROGRESO_VACIO, seguidas: 2, record: 2 }, contra(null, 3), 'ganas');
    expect(p).toMatchObject({ seguidas: 3, record: 3, jefesVencidos: [], monedas: 0 });
    expect(abrirDuelo(p, null).partida).toMatchObject({ jefe: null, ronda: 4 });
    expect(cerrarDuelo(p, contra(null, 4), 'tablas').seguidas).toBe(3);
    p = cerrarDuelo(p, contra(null, 4), 'pierdes');
    expect(p).toMatchObject({ seguidas: 0, record: 3, derrota: null });
  });
});
