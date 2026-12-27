// Hace jugar a los rivales entre sí para comprobar que cada uno es más fuerte que el anterior.
// Uso: node herramientas/medir-rivales.mjs [partidas por pareja] [primera pareja], o «remates»
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Chess } from 'chess.js';
import { build } from 'vite';

const dir = mkdtempSync(join(tmpdir(), 'rivales-'));
await build({ configFile: false, logLevel: 'error', build: { outDir: dir, minify: false, lib: { entry: 'src/dominio/rival.ts', formats: ['es'], fileName: 'rival' } } });
const { JEFES, elegirJugada, perfilInfinito, comoMira } = await import(pathToFileURL(join(dir, 'rival.js')));

function motor() {
  const p = spawn(process.execPath, [createRequire(import.meta.url).resolve('stockfish/bin/stockfish-19-lite-single.js')]);
  let texto = '';
  let avisar = () => {};
  p.stdout.on('data', (d) => {
    texto += d;
    avisar();
  });
  const hasta = (fin) =>
    new Promise((ok) => {
      avisar = () => {
        if (!texto.includes(fin)) return;
        const t = texto;
        texto = '';
        ok(t);
      };
      avisar();
    });
  return {
    async pedir(orden, fin) {
      const r = hasta(fin);
      p.stdin.write(`${orden}\n`);
      return r;
    },
    cerrar: () => p.kill(),
  };
}

function leer(texto) {
  const porJugada = new Map();
  for (const l of texto.split('\n')) {
    const m = /score (cp|mate) (-?\d+).* pv (\S+)/.exec(l);
    if (m) porJugada.set(m[3], m[1] === 'cp' ? Number(m[2]) : Math.sign(Number(m[2])) * 10_000);
  }
  return [...porJugada].map(([jugada, puntos]) => ({ jugada, puntos }));
}

async function mover(m, fen, perfil) {
  if (perfil.azar) {
    const todas = new Chess(fen).moves();
    return todas[Math.floor(Math.random() * todas.length)];
  }
  if (perfil.elo) {
    const t = await m.pedir(`setoption name MultiPV value 1\nsetoption name UCI_LimitStrength value true\nsetoption name UCI_Elo value ${perfil.elo}\nposition fen ${fen}\ngo movetime 40`, 'bestmove');
    return /bestmove (\S+)/.exec(t)[1];
  }
  const mira = comoMira(fen, perfil);
  const t = await m.pedir(`setoption name UCI_LimitStrength value false\nsetoption name MultiPV value ${mira.variantes}\nposition fen ${fen}\ngo depth ${mira.profundidad} movetime 5000`, 'bestmove');
  return elegirJugada(fen, leer(t), perfil, Math.random);
}

async function partida(m, blancas, negras, inicio) {
  const t = new Chess(inicio);
  while (!t.isGameOver() && t.history().length < 240) t.move(await mover(m, t.fen(), t.turn() === 'w' ? blancas : negras));
  return t.isCheckmate() ? (t.turn() === 'w' ? 0 : 1) : 0.5;
}

if (process.argv[2] === 'remates') {
  const m = motor();
  await m.pedir('uci', 'uciok');
  for (const [final, fen] of [['dama', '4k3/8/8/8/8/8/8/3QK3 w - - 0 1'], ['dama y torre', '4k3/8/8/8/8/8/8/R2QK3 w - - 0 1'], ['torre', '4k3/8/8/8/8/8/8/R3K3 w - - 0 1']])
    for (const i of [0, 4, 7]) {
      let g = 0;
      for (let k = 0; k < 8; k++) if ((await partida(m, JEFES[i], JEFES[7], fen)) === 1) g++;
      console.log(`Jefe ${i + 1} remata con ${final}: ${g} de 8`);
    }
  m.cerrar();
  process.exit(0);
}

const n = Number(process.argv[2] ?? 20);
const nombres = ['Pau', 'Lola', 'Nuria', 'Blas', 'Greta', 'Teo', 'Inés', 'La Dama'];
const parejas = JEFES.slice(1).map((p, i) => [nombres[i + 1], p, nombres[i], JEFES[i]]);
parejas.push(['La Dama', JEFES[7], 'Stockfish limitado a 1320', { elo: 1320 }], ['Pau', JEFES[0], 'uno que mueve al azar', { azar: true }], ['Infinito 10', perfilInfinito(10), 'La Dama', JEFES[7]]);
await Promise.all(
  [0, 1].map(async (k) => {
    const m = motor();
    await m.pedir('uci', 'uciok');
    for (const [a, pa, b, pb] of parejas.slice(Number(process.argv[3] ?? 0)).filter((_, i) => i % 2 === k)) {
      let puntos = 0;
      for (let i = 0; i < n; i++) puntos += i % 2 ? 1 - (await partida(m, pb, pa)) : await partida(m, pa, pb);
      console.log(`${a} contra ${b}: ${((100 * puntos) / n).toFixed(0)} %`);
    }
    m.cerrar();
  }),
);
