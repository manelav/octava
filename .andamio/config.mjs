// Lectura y validación de andamio.json. Sin dependencias, a propósito.
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const NIVELES = ['completo', 'prototipo'];

// Las pruebas pueden cruzar capas: comprueban cómo encajan.
export const PRUEBAS = ['\\.(test|spec)\\.[cm]?[jt]sx?$', '(^|/)(test_[^/]*|[^/]*_test|conftest)\\.py$'];

export function buscarRaiz(desde = process.cwd()) {
  let dir = resolve(desde);
  for (;;) {
    if (existsSync(join(dir, 'andamio.json'))) return dir;
    const padre = dirname(dir);
    if (padre === dir) return null;
    dir = padre;
  }
}

export function leerConfig(raiz) {
  let c;
  try {
    c = JSON.parse(readFileSync(join(raiz, 'andamio.json'), 'utf8').replace(/^\uFEFF/, ''));
  } catch (e) {
    throw new Error(`andamio.json no se puede leer: ${e.message}`);
  }
  if (!NIVELES.includes(c.nivel)) throw new Error(`andamio.json: «nivel» tiene que ser ${NIVELES.join(' o ')}`);
  return {
    ...c,
    codigo: c.codigo ?? ['src'],
    ramas: { protegidas: ['main'], ...c.ramas },
    gestor: { tipo: 'ninguno', ...c.gestor },
    comprobaciones: c.comprobaciones ?? [],
    arquitectura: { alias: {}, raices: [''], capas: [], ignorar: PRUEBAS, ...c.arquitectura },
    critico: c.critico ?? [],
    skills: c.skills ?? {},
  };
}

export const barras = (p) => p.replaceAll('\\', '/');

export function esPrincipal(url) {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(url));
  } catch {
    return false;
  }
}

export function raizOSalir() {
  const raiz = buscarRaiz();
  if (!raiz) {
    console.error('No encuentro andamio.json en esta carpeta ni en las superiores.');
    process.exit(2);
  }
  return raiz;
}
