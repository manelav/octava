import { describe, expect, it } from 'vitest';
import { empezar, jugar } from './ejercicio';
import { buscarErrores, comoProblemas, desenlace, describir, deshacer, esTuTurno, esValida, fenDe, mover, nuevaPartida, pideCoronar, puedeDeshacer, type Partida } from './partida';

const con = (jugadas: string[], color: 'w' | 'b' = 'w'): Partida => ({ ...nuevaPartida(1, 0, color), jugadas });
const LOCO = ['f2f3', 'e7e5', 'g2g4', 'd8h4'];

describe('partida', () => {
  it('sigue las reglas normales y rechaza lo ilegal', () => {
    expect(mover(con([]), 'e2e4')?.jugadas).toEqual(['e2e4']);
    expect(mover(con([]), 'e2e5')).toBeNull();
    expect(esValida(con(['e2e4', 'e2e4']))).toBe(false);
    expect([esTuTurno(con([])), esTuTurno(con(['e2e4'])), esTuTurno(con(['e2e4'], 'b'))]).toEqual([true, false, true]);
  });
  it('sabe quién gana', () => {
    expect([desenlace(con(LOCO)), desenlace(con(LOCO, 'b')), desenlace(con(['e2e4']))]).toEqual(['pierdes', 'ganas', 'sigue']);
  });
  it('declara tablas por repetición, que depende de toda la partida', () => {
    const vuelta = ['g1f3', 'g8f6', 'f3g1', 'f6g8'];
    expect(desenlace(con(vuelta))).toBe('sigue');
    expect(desenlace(con([...vuelta, ...vuelta]))).toBe('tablas');
  });
  it('da dos pistas y un deshacer, y nada contra La Dama', () => {
    expect(nuevaPartida(3, 0, 'w')).toMatchObject({ pistas: 2, deshacer: 1 });
    expect(nuevaPartida(null, 4, 'w')).toMatchObject({ pistas: 2, deshacer: 1 });
    expect(nuevaPartida(8, 0, 'w')).toMatchObject({ pistas: 0, deshacer: 0 });
  });
  it('deshacer quita tu jugada y la del rival, una sola vez', () => {
    const p = deshacer(con(['e2e4', 'e7e5', 'g1f3', 'b8c6']));
    expect(p).toMatchObject({ jugadas: ['e2e4', 'e7e5'], deshacer: 0 });
    expect(deshacer(p)).toBe(p);
    expect([puedeDeshacer(con([])), puedeDeshacer(con(['e2e4']))]).toEqual([false, false]);
  });
  it('al coronar se elige la pieza', () => {
    const casi = ['a2a4', 'b7b5', 'a4b5', 'a7a6', 'b5a6', 'c8b7', 'a6b7', 'd7d6'];
    expect(pideCoronar(fenDe(con(casi)), 'b7', 'a8')).toBe(true);
    expect(pideCoronar(fenDe(con([])), 'e2', 'e4')).toBe(false);
    expect(mover(con(casi), 'b7a8')).toBeNull();
    expect(fenDe(mover(con(casi), 'b7a8n') ?? con([]))).toMatch(/^Nn1qkbnr/);
  });
  it.each([
    ['ahogado', 'e2e3 a7a5 d1h5 a8a6 h5a5 h7h5 h2h4 a6h6 a5c7 f7f6 c7d7 e8f7 d7b7 d8d3 b7b8 d3h7 b8c8 f7g6 c8e6'],
  ])('son tablas: %s', (_, jugadas) => {
    expect(desenlace(con(jugadas.split(' ')))).toBe('tablas');
  });
  it('permite enrocar y capturar al paso', () => {
    expect(fenDe(mover(con(['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5']), 'e1g1') ?? con([]))).toContain('RNBQ1RK1');
    expect(fenDe(mover(con(['e2e4', 'a7a6', 'e4e5', 'd7d5']), 'e5d6') ?? con([]))).toMatch(/^rnbqkbnr\/1pp1pppp\/p2P4/);
  });
  it('describe las jugadas sin notación', () => {
    expect(describir(fenDe(con([])), 'g1f3')).toEqual({ pieza: 'n', hasta: 'f3', captura: false, enroque: false });
    expect(describir('4k3/8/8/3r4/8/8/8/3RK2R w K - 0 1', 'd1d5')).toMatchObject({ pieza: 'r', captura: true });
    expect(describir('4k3/8/8/8/8/8/8/4K2R w K - 0 1', 'e1g1').enroque).toBe(true);
    expect(describir('8/P6k/8/8/8/8/8/K7 w - - 0 1', 'a7a8n').corona).toBe('n');
  });
});

describe('errores', () => {
  it('no hace un problema de lo que pide coronar otra pieza: la app corona dama', async () => {
    const p = con(['e2e4', 'e7e5', 'a2a3']);
    const errores = await buscarErrores(p, (fen) => Promise.resolve([{ jugada: fen.includes(' w ') ? 'a7a8n' : 'x', puntos: fen.includes(' w ') ? 500 : 0 }]), () => undefined);
    expect(errores).toEqual([]);
  });
  const MATE = 9999;
  it('encuentra lo que costó la partida y lo convierte en un problema que se puede resolver', async () => {
    const avances: number[] = [];
    const errores = await buscarErrores(
      con(LOCO),
      (fen, variantes) => {
        if (variantes > 1) return Promise.resolve([{ jugada: 'e2e4', puntos: 40 }, { jugada: 'd2d4', puntos: 20 }, { jugada: 'h2h4', puntos: -200 }]);
        return Promise.resolve([fen.includes(' w ') ? { jugada: 'e2e4', puntos: 40 } : { jugada: 'd8h4', puntos: fen.includes('6P1') ? MATE : 30 }]);
      },
      (x) => avances.push(x),
    );
    expect(errores).toEqual([expect.objectContaining({ numero: 2, jugada: 'g2g4', mejor: 'e2e4', tambien: ['d2d4'], motivo: 'mate-permitido', previa: 'e7e5' })]);
    expect(avances).toEqual([0.5, 1]);
    const [problema] = comoProblemas(errores, 640);
    if (!problema) throw new Error('Falta el problema');
    expect(problema.nivel).toBe(640);
    const intento = (a: string, b: string) => jugar(problema, empezar(problema), a, b).tipo;
    expect([intento('e2', 'e4'), intento('d2', 'd4'), intento('h2', 'h4'), intento('g2', 'g4')]).toEqual(['acierto', 'acierto', 'fallo', 'fallo']);
  });
  it.each([
    ['mate-perdido', ['e2e4', 'f7f6', 'd2d4', 'g7g5', 'a2a3'], [{ jugada: 'd1h5', puntos: MATE }], 0],
    ['pieza-regalada', ['e2e4', 'e7e5', 'd1g4', 'a7a6', 'g4g5'], [{ jugada: 'g1f3', puntos: 50 }], 800],
    ['captura-perdida', ['e2e4', 'd7d5', 'a2a3'], [{ jugada: 'e4d5', puntos: 200 }], 0],
    ['otro', ['e2e4', 'e7e5', 'a2a3'], [{ jugada: 'g1f3', puntos: 200 }], 0],
  ])('explica el motivo: %s', async (motivo, jugadas, opciones, despues) => {
    const ultima = fenDe(con(jugadas.slice(0, -1)));
    const errores = await buscarErrores(
      con(jugadas),
      (fen) => Promise.resolve(fen === ultima ? opciones : fen.includes(' w ') ? [] : [{ jugada: 'x', puntos: despues }]),
      () => undefined,
    );
    expect(errores.map((e) => e.motivo)).toEqual([motivo]);
  });
  it('se queda con los tres peores, en orden y sin repetir la lección, y no insiste cuando ya estaba perdida', async () => {
    const jugadas = ['a2a3', 'a7a6', 'b2b3', 'b7b6', 'c2c3', 'c7c6', 'd2d3', 'd7d6', 'e2e3', 'e7e6'];
    const costes = [200, 160, 400, 300, 900];
    let i = -1;
    const errores = await buscarErrores(
      con(jugadas),
      (fen, variantes) => {
        if (variantes > 1) return Promise.resolve([]);
        const mia = fen.includes(' w ');
        if (mia) i++;
        return Promise.resolve([mia ? { jugada: ['g1f3', 'b1c3', 'g1h3', 'g1f3', 'b1c3'][i] ?? '', puntos: i === 4 ? -900 : 0 } : { jugada: 'x', puntos: costes[i] ?? 0 }]);
      },
      () => undefined,
    );
    expect(errores.map((e) => [e.numero, e.perdida])).toEqual([[2, 160], [3, 400], [4, 300]]);
  });
});
