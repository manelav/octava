import type { Motor } from '../aplicacion/motor';
import type { Candidata } from '../dominio/rival';

const MATE = 10_000;
const PACIENCIA = 20_000;
/** En un móvil lento se responde con lo que se haya visto hasta aquí. */
const TIEMPO = 5000;
/** Lo publica vite.config.ts, con su .wasm al lado. */
const CODIGO = `${import.meta.env.BASE_URL}motor/stockfish.js`;

/** Lee las líneas «info» del motor y se queda con la última valoración de cada variante. */
export function leerAnalisis(lineas: readonly string[]): Candidata[] {
  const porVariante = new Map<number, Candidata>();
  for (const l of lineas) {
    const m = /\bmultipv (\d+) .*?\bscore (cp|mate) (-?\d+)\b.*? pv ([a-h][1-8][a-h][1-8][qrbn]?)/.exec(l);
    if (!m?.[1] || !m[3] || !m[4]) continue;
    const n = Number(m[3]);
    porVariante.set(Number(m[1]), { jugada: m[4], puntos: m[2] === 'cp' ? n : n > 0 ? MATE - n : -MATE - n });
  }
  return [...porVariante.entries()].sort(([a], [b]) => a - b).map(([, c]) => c);
}

/** Stockfish en un hilo aparte. Se arranca con la primera petición y atiende de una en una. */
export function crearMotor(crearHilo: () => Worker = () => new Worker(CODIGO)): Motor {
  let hilo: Worker | null = null;
  let cola: Promise<unknown> = Promise.resolve();

  const pedir = (ordenes: readonly string[]): Promise<string[]> =>
    new Promise((ok, mal) => {
      const h = (hilo ??= crearHilo());
      const lineas: string[] = [];
      const soltar = () => {
        clearTimeout(reloj);
        h.removeEventListener('message', oir);
        h.removeEventListener('error', fallar);
      };
      // Tras un fallo se tira el hilo: la siguiente petición arranca otro limpio.
      const fallar = () => {
        soltar();
        h.terminate();
        hilo = null;
        mal(new Error('El motor no responde'));
      };
      const oir = (e: MessageEvent) => {
        const linea = String(e.data);
        lineas.push(linea);
        if (!linea.startsWith('bestmove')) return;
        soltar();
        ok(lineas);
      };
      const reloj = setTimeout(fallar, PACIENCIA);
      h.addEventListener('message', oir);
      h.addEventListener('error', fallar);
      for (const o of ordenes) h.postMessage(o);
    });

  return {
    analizar(fen, profundidad, variantes) {
      const turno = cola.then(() => pedir([`setoption name MultiPV value ${String(variantes)}`, `position fen ${fen}`, `go depth ${String(profundidad)} movetime ${String(TIEMPO)}`]));
      cola = turno.catch(() => undefined);
      return turno.then(leerAnalisis);
    },
  };
}
