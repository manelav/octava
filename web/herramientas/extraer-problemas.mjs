// Saca del CSV de problemas de Lichess (CC0) la muestra que lleva la app y comprueba cada solución.
// Uso: node herramientas/extraer-problemas.mjs <ruta al CSV descomprimido>
import { createReadStream, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { Chess } from 'chess.js';

const POR_MUNDO = 10;
const POR_TRAMO = 90;
const SALIDA = new URL('../src/contenido/', import.meta.url);

// Un mundo, un tema. El nivel sube dentro de cada mundo y de un mundo al siguiente.
const MUNDOS = [
  { tema: 'hangingPiece', de: 400, a: 800, vale: (t) => t.has('hangingPiece') },
  { tema: 'mateIn1', de: 500, a: 900, vale: (t) => t.has('mateIn1') },
  { tema: 'fork', de: 700, a: 1050, vale: (t) => t.has('fork') && !t.has('mate') },
  { tema: 'pin', de: 850, a: 1200, vale: (t) => t.has('pin') && !t.has('mate') },
  { tema: 'opening', de: 900, a: 1250, vale: (t) => t.has('opening') },
  { tema: 'middlegame', de: 1100, a: 1450, vale: (t) => t.has('middlegame') && ['kingsideAttack', 'discoveredAttack', 'deflection', 'attraction'].some((x) => t.has(x)) },
  { tema: 'pawnEndgame', de: 1100, a: 1550, vale: (t) => t.has('pawnEndgame') },
  { tema: 'promotion', de: 1300, a: 1800, vale: (t) => t.has('promotion') || t.has('advancedPawn') },
];
// De lo más concreto a lo más general: la primera que coincide decide la explicación.
const TEMAS = ['smotheredMate', 'backRankMate', 'mateIn1', 'mateIn2', 'mate', 'fork', 'skewer', 'discoveredAttack', 'trappedPiece', 'hangingPiece', 'pin', 'promotion', 'deflection', 'attraction', 'sacrifice', 'pawnEndgame'];

const ruta = process.argv[2];
if (!ruta) {
  console.error('Falta la ruta del CSV.');
  process.exit(2);
}

/** Aplica la jugada del rival y comprueba la solución. Devuelve null si no sirve para la app. */
function preparar(f) {
  const jugadas = f.Moves.split(' ');
  // La app corona siempre dama, así que se descartan las que piden otra pieza.
  if (jugadas.length < 2 || jugadas.length % 2 || jugadas.length > 8 || jugadas.some((j) => j[4] && j[4] !== 'q')) return null;
  const tablero = new Chess(f.FEN);
  const mover = (j) => tablero.move({ from: j.slice(0, 2), to: j.slice(2, 4), promotion: j[4] });
  try {
    mover(jugadas[0]);
    const fen = tablero.fen();
    jugadas.slice(1).forEach(mover);
    return { id: f.PuzzleId, fen, previa: jugadas[0].slice(0, 4), solucion: jugadas.slice(1), nivel: Number(f.Rating) };
  } catch {
    return null;
  }
}

/** Elige `n` repartidos por nivel. */
const repartir = (lista, n) => {
  const orden = [...lista].sort((a, b) => a.nivel - b.nivel || (a.id < b.id ? -1 : 1));
  if (orden.length <= n) return orden;
  return Array.from({ length: n }, (_, i) => orden[Math.floor((i * (orden.length - 1)) / (n - 1))]);
};

const candidatos = [];
let cabecera;
for await (const linea of createInterface({ input: createReadStream(ruta) })) {
  const celdas = linea.trim().split(',');
  if (!cabecera) {
    cabecera = celdas;
    continue;
  }
  const f = Object.fromEntries(cabecera.map((c, i) => [c, celdas[i]]));
  // Con el CSV oficial se quitan los poco probados; las copias recortadas no traen estas columnas.
  if (Number(f.RatingDeviation ?? 0) > 100 || Number(f.Popularity ?? 100) < 85) continue;
  candidatos.push({ ...f, temas: new Set(f.Themes.split(' ')), n: Number(f.Rating) });
}

const usados = new Set();
const tomar = (filas, n, tema) =>
  repartir(filas.filter((f) => !usados.has(f.PuzzleId)).map((f) => ({ f, e: preparar(f), nivel: f.n, id: f.PuzzleId })).filter((x) => x.e), n).map(({ f, e }) => {
    usados.add(e.id);
    return { ...e, tema: tema ?? TEMAS.find((t) => f.temas.has(t)) ?? 'advantage' };
  });

const mundos = MUNDOS.map((m) => {
  const lista = tomar(candidatos.filter((f) => f.n >= m.de && f.n <= m.a && m.vale(f.temas)), POR_MUNDO, m.tema);
  if (lista.length !== POR_MUNDO) throw new Error(`Solo hay ${lista.length} problemas de ${m.tema}`);
  return lista;
});
const libres = [];
for (let de = 400; de < 2200; de += 100) libres.push(...tomar(candidatos.filter((f) => f.n >= de && f.n < de + 100), de >= 700 && de < 1200 ? POR_TRAMO + 30 : POR_TRAMO));

const escribir = (nombre, datos) => {
  writeFileSync(fileURLToPath(new URL(nombre, SALIDA)), datos);
};
const lineas = (l, s) => l.map((e) => s + JSON.stringify(e)).join(',\n');
escribir('mundos.json', `[\n${mundos.map((m) => `  [\n${lineas(m, '    ')}\n  ]`).join(',\n')}\n]\n`);
escribir('libres.json', `[\n${lineas(libres, '  ')}\n]\n`);
console.log(`${mundos.flat().length} de mundos y ${libres.length} libres, de ${candidatos.length} candidatos.`);
