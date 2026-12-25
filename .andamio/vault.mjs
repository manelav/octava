// El vault es la memoria del proyecto. «indice» lo resume; «comprobar» detecta notas rotas.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { barras, esPrincipal, raizOSalir } from './config.mjs';

export const TIPOS = {
  decisiones: { tipo: 'decision', estados: ['propuesta', 'aceptada', 'sustituida'] },
  funcionalidades: { tipo: 'funcionalidad', estados: ['diseno', 'planificada', 'en-curso', 'en-revision', 'terminada', 'descartada'] },
  errores: { tipo: 'error', estados: ['abierto', 'corregido'] },
  arquitectura: { tipo: 'arquitectura', estados: ['vigente', 'sustituida'] },
  convenciones: { tipo: 'convencion', estados: ['vigente', 'sustituida'] },
};

function* notas(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* notas(p);
    else if (e.name.endsWith('.md')) yield p;
  }
}

export function frontmatter(texto) {
  const m = texto.replace(/^\uFEFF/, '').match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return null;
  const datos = {};
  for (const l of m[1].split(/\r?\n/)) {
    const k = l.match(/^([\w-]+):\s*(.*)$/);
    if (k) datos[k[1]] = k[2].trim().replace(/^(["'])(.*)\1$/, '$2');
  }
  return datos;
}

export function leerVault(vault) {
  return [...notas(vault)].map((abs) => {
    const ruta = barras(relative(vault, abs));
    const texto = readFileSync(abs, 'utf8');
    return { ruta, carpeta: ruta.includes('/') ? ruta.split('/')[0] : '', nombre: basename(ruta, '.md'), texto, datos: frontmatter(texto) };
  });
}

export function comprobarVault(vault) {
  if (!existsSync(vault)) return ['No existe la carpeta vault/'];
  const lista = leerVault(vault);
  const errores = [];
  const nombres = new Map();
  for (const n of lista) {
    const k = n.nombre.toLowerCase();
    if (nombres.has(k)) errores.push(`${n.ruta}: se llama igual que ${nombres.get(k)}`);
    nombres.set(k, n.ruta);
  }
  for (const n of lista) {
    if (n.carpeta === 'plantillas') continue;
    const regla = TIPOS[n.carpeta];
    if (regla) {
      if (!n.datos) errores.push(`${n.ruta}: le falta la cabecera (tipo, estado, fecha, resumen)`);
      else {
        if (n.datos.tipo !== regla.tipo) errores.push(`${n.ruta}: «tipo» tiene que ser ${regla.tipo}`);
        if (!regla.estados.includes(n.datos.estado)) errores.push(`${n.ruta}: «estado» tiene que ser ${regla.estados.join(', ')}`);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(n.datos.fecha ?? '')) errores.push(`${n.ruta}: «fecha» tiene que ser AAAA-MM-DD`);
        if (!n.datos.resumen) errores.push(`${n.ruta}: le falta «resumen», que es lo que se lee en el índice`);
      }
      if (['decisiones', 'errores'].includes(n.carpeta) && !/^\d{4}-\d{2}-\d{2}-/.test(n.nombre)) errores.push(`${n.ruta}: el nombre empieza por la fecha, AAAA-MM-DD-tema`);
    }
    const prosa = n.texto.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');
    for (const m of prosa.matchAll(/!?\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\\?\|[^\]]*)?\]\]/g)) {
      const destino = m[1].trim().replace(/\\$/, '');
      if (/\.(png|jpe?g|svg|gif|webp|pdf|canvas|base)$/i.test(destino)) continue;
      if (!nombres.has(basename(destino, '.md').toLowerCase())) errores.push(`${n.ruta}: enlace roto a [[${destino}]]`);
    }
  }
  return errores;
}

export function indice(vault, max = 6000) {
  const lista = leerVault(vault).filter((n) => TIPOS[n.carpeta] && n.datos);
  const de = (carpeta, filtro = () => true) =>
    lista.filter((n) => n.carpeta === carpeta && filtro(n)).sort((a, b) => (b.datos.fecha ?? '').localeCompare(a.datos.fecha ?? ''));
  const fila = (n) => `- vault/${n.ruta} · ${n.datos.estado} · ${n.datos.resumen ?? ''}`;
  const bloques = [
    ['En marcha', de('funcionalidades', (n) => !['terminada', 'descartada'].includes(n.datos.estado))],
    ['Errores abiertos', de('errores', (n) => n.datos.estado === 'abierto')],
    ['Arquitectura vigente', de('arquitectura', (n) => n.datos.estado === 'vigente')],
    ['Decisiones vigentes', de('decisiones', (n) => n.datos.estado !== 'sustituida')],
    ['Convenciones', de('convenciones', (n) => n.datos.estado === 'vigente')],
    ['Terminadas hace poco', de('funcionalidades', (n) => n.datos.estado === 'terminada').slice(0, 10)],
  ];
  let texto = '';
  let omitidas = 0;
  for (const [titulo, ns] of bloques) {
    if (!ns.length) continue;
    texto += `\n## ${titulo}\n`;
    for (const n of ns) {
      const f = fila(n) + '\n';
      if (texto.length + f.length > max) omitidas++;
      else texto += f;
    }
  }
  if (omitidas) texto += `\n(${omitidas} notas más: búscalas en vault/ con Grep.)\n`;
  return texto.trim() || 'El vault todavía no tiene notas.';
}

if (esPrincipal(import.meta.url)) {
  const vault = join(raizOSalir(), 'vault');
  if (process.argv[2] === 'indice') console.log(indice(vault));
  else {
    const errores = comprobarVault(vault);
    for (const e of errores) console.error(`error  ${e}`);
    console.log(`Vault: ${errores.length} errores.`);
    process.exit(errores.length ? 1 : 0);
  }
}
