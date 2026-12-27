// Comprueba que el código respeta las capas declaradas en andamio.json.
// Entiende los imports de JavaScript/TypeScript y Python.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, posix, relative } from 'node:path';
import { barras, esPrincipal, leerConfig, raizOSalir } from './config.mjs';

const JS = /\.(?:[cm]?[jt]sx?|vue|svelte)$/;
const PY = /\.py$/;
const IGNORAR = new Set(['node_modules', '.git', 'dist', 'build', 'coverage', '.venv', 'venv', '__pycache__', '.next', '.expo']);

function* archivos(dir) {
  if (!existsSync(dir)) return;
  if (statSync(dir).isFile()) {
    yield dir;
    return;
  }
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (IGNORAR.has(e.name)) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* archivos(p);
    else if (JS.test(e.name) || PY.test(e.name)) yield p;
  }
}

const linea = (texto, i) => texto.slice(0, i).split('\n').length;

export function importsJs(texto) {
  const res = [];
  const limpio = texto
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|\s)\/\/[^\n]*/g, (m) => m.replace(/[^\n]/g, ' '));
  const re = /(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*|\bimport\s+)(['"`])([^'"`\n]+)\1/g;
  for (const m of limpio.matchAll(re)) res.push({ destino: m[2], linea: linea(limpio, m.index) });
  return res;
}

export function importsPy(texto) {
  const res = [];
  const limpio = texto
    .replace(/("""|''')[\s\S]*?\1/g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/#[^\n]*/g, '')
    .replace(/\\\r?\n/g, '  ');
  for (const m of limpio.matchAll(/^[ \t]*from[ \t]+(\.*[\w.]*)[ \t]+import[ \t]+(\([^)]*\)|[^\n;]+)/gm)) {
    const nombres = m[2].replace(/[()\s]+/g, ' ').split(',').map((n) => n.trim().split(' ')[0]).filter(Boolean);
    res.push({ modulo: m[1], nombres, linea: linea(limpio, m.index) });
  }
  for (const m of limpio.matchAll(/^[ \t]*import[ \t]+([^\n;]+)/gm)) {
    for (const n of m[1].split(',')) {
      const modulo = n.trim().split(/\s+/)[0];
      if (modulo) res.push({ modulo, nombres: [], linea: linea(limpio, m.index) });
    }
  }
  return res;
}

const dentro = (ruta, base) => ruta === base || ruta.startsWith(base.replace(/\/$/, '') + '/');

export function capaDe(ruta, capas) {
  return capas.filter((c) => dentro(ruta, barras(c.ruta))).sort((a, b) => b.ruta.length - a.ruta.length)[0] ?? null;
}

function resolverJs(destino, desde, alias) {
  if (destino.startsWith('.')) return { ruta: posix.normalize(posix.join(posix.dirname(desde), destino)) };
  const pre = Object.keys(alias).filter((a) => destino.startsWith(a)).sort((a, b) => b.length - a.length)[0];
  if (pre !== undefined) return { ruta: posix.normalize(alias[pre] + destino.slice(pre.length)) };
  const partes = destino.replace(/^node:/, '').split('/');
  return { paquete: destino.startsWith('@') ? partes.slice(0, 2).join('/') : partes[0] };
}

function resolverPy({ modulo, nombres }, desde, raiz, raices) {
  const puntos = modulo.match(/^\.*/)[0].length;
  const partes = modulo.slice(puntos).split('.').filter(Boolean);
  const existe = (p) => existsSync(join(raiz, p + '.py')) || existsSync(join(raiz, p));
  const conNombres = (base) => {
    const hijos = nombres.map((n) => posix.join(base, n)).filter(existe);
    return hijos.length ? hijos.map((ruta) => ({ ruta })) : [{ ruta: base }];
  };
  if (puntos) {
    let dir = posix.dirname(desde);
    for (let i = 1; i < puntos; i++) dir = posix.dirname(dir);
    return conNombres(posix.join(dir, ...partes));
  }
  for (const r of raices) {
    if (partes.length && existe(posix.join(r, partes[0]))) return conNombres(posix.join(r, ...partes));
  }
  return [{ paquete: modulo }];
}

export function comprobarArquitectura(raiz, config) {
  const { capas, alias, raices } = config.arquitectura;
  // Los patrones salen de andamio.json o de PRUEBAS, nunca de un usuario.
  const ignorar = config.arquitectura.ignorar.map((r) => new RegExp(r)); // nosemgrep: javascript.lang.security.audit.detect-non-literal-regexp.detect-non-literal-regexp
  const nombres = new Set(capas.map((c) => c.nombre));
  const errores = [];
  const avisos = [];
  for (const c of capas) {
    for (const u of c.puede_usar ?? []) if (!nombres.has(u)) errores.push(`andamio.json: la capa «${c.nombre}» usa «${u}», que no existe`);
    if (!existsSync(join(raiz, c.ruta))) avisos.push(`La capa «${c.nombre}» apunta a ${c.ruta}, que todavía no existe`);
  }
  const vistos = new Set();
  let revisados = 0;
  for (const base of new Set([...config.codigo, ...capas.map((c) => c.ruta)])) {
    for (const abs of archivos(join(raiz, base))) {
      const ruta = barras(relative(raiz, abs));
      if (vistos.has(ruta) || ignorar.some((r) => r.test(ruta))) continue;
      vistos.add(ruta);
      const capa = capaDe(ruta, capas);
      if (!capa) {
        if (capas.length) avisos.push(`${ruta} no pertenece a ninguna capa`);
        continue;
      }
      revisados++;
      const texto = readFileSync(abs, 'utf8');
      const usos = PY.test(ruta)
        ? importsPy(texto).flatMap((i) => resolverPy(i, ruta, raiz, raices).map((d) => ({ ...d, linea: i.linea })))
        : importsJs(texto).map((i) => ({ ...resolverJs(i.destino, ruta, alias), linea: i.linea }));
      for (const u of usos) {
        if (u.paquete) {
          const malo = (capa.paquetes_prohibidos ?? []).find((p) => u.paquete === p || u.paquete.startsWith(p + '.') || u.paquete.startsWith(p + '/'));
          if (malo) errores.push(`${ruta}:${u.linea} · «${capa.nombre}» no puede usar el paquete ${u.paquete}`);
          continue;
        }
        const otra = capaDe(u.ruta, capas);
        if (otra && otra.nombre !== capa.nombre && !(capa.puede_usar ?? []).includes(otra.nombre)) {
          errores.push(`${ruta}:${u.linea} · «${capa.nombre}» no puede depender de «${otra.nombre}» (${u.ruta})`);
        }
      }
    }
  }
  return { errores, avisos, revisados, capas: capas.length };
}

if (esPrincipal(import.meta.url)) {
  const raiz = raizOSalir();
  const config = leerConfig(raiz);
  const r = comprobarArquitectura(raiz, config);
  for (const a of r.avisos.slice(0, 20)) console.log(`aviso  ${a}`);
  for (const e of r.errores) console.error(`error  ${e}`);
  if (!r.capas && config.nivel === 'completo') {
    console.error('error  No hay capas declaradas en andamio.json. En nivel completo son obligatorias.');
    process.exit(1);
  }
  console.log(`Arquitectura: ${r.revisados} archivos, ${r.capas} capas, ${r.errores.length} errores.`);
  process.exit(r.errores.length ? 1 : 0);
}
