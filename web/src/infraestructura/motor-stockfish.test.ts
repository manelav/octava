import { describe, expect, it, vi } from 'vitest';
import { crearMotor, leerAnalisis } from './motor-stockfish';

it('lee la última valoración de cada variante, con los mates por delante', () => {
  expect(
    leerAnalisis([
      'info depth 1 seldepth 2 multipv 1 score cp 12 nodes 20 pv a2a3 a7a6',
      'info depth 2 seldepth 3 multipv 2 score cp -35 nodes 40 pv d2d4',
      'info depth 2 seldepth 3 multipv 1 score mate 3 nodes 40 pv e7e8q a1a2',
      'info depth 2 multipv 3 score mate -2 nodes 40 pv g2g4',
      'info string hola',
      'bestmove e7e8q',
    ]),
  ).toEqual([{ jugada: 'e7e8q', puntos: 9997 }, { jugada: 'd2d4', puntos: -35 }, { jugada: 'g2g4', puntos: -9998 }]);
});

class HiloFalso extends EventTarget {
  ordenes: string[] = [];
  terminate = vi.fn();
  constructor(private readonly roto = false) {
    super();
  }
  postMessage(o: string) {
    this.ordenes.push(o);
    if (!o.startsWith('go')) return;
    queueMicrotask(() => {
      if (this.roto) {
        this.dispatchEvent(new Event('error'));
        return;
      }
      for (const data of ['info depth 1 multipv 1 score cp 5 pv e2e4', 'bestmove e2e4']) this.dispatchEvent(new MessageEvent('message', { data }));
    });
  }
}

describe('crearMotor', () => {
  it('no arranca hasta la primera petición y atiende de una en una', async () => {
    const hilo = new HiloFalso();
    const crear = vi.fn(() => hilo as unknown as Worker);
    const motor = crearMotor(crear);
    expect(crear).not.toHaveBeenCalled();
    const dos = await Promise.all([motor.analizar('A', 3, 1), motor.analizar('B', 4, 2)]);
    expect(dos).toEqual([[{ jugada: 'e2e4', puntos: 5 }], [{ jugada: 'e2e4', puntos: 5 }]]);
    expect(crear).toHaveBeenCalledTimes(1);
    expect(hilo.ordenes).toEqual(['setoption name MultiPV value 1', 'position fen A', 'go depth 3 movetime 5000', 'setoption name MultiPV value 2', 'position fen B', 'go depth 4 movetime 5000']);
  });
  it('si falla, avisa y la siguiente vez arranca otro', async () => {
    const roto = new HiloFalso(true);
    const hilos = [roto, new HiloFalso()];
    const motor = crearMotor(() => hilos.shift() as unknown as Worker);
    await expect(motor.analizar('A', 1, 1)).rejects.toThrow('no responde');
    expect(roto.terminate).toHaveBeenCalled();
    await expect(motor.analizar('A', 1, 1)).resolves.toHaveLength(1);
  });
});
