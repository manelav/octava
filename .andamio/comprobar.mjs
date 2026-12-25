// Una sola orden para saber si el proyecto está sano: node .andamio/comprobar.mjs [rapido|ci]
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { comprobarArquitectura } from './arquitectura.mjs';
import { esPrincipal, leerConfig, raizOSalir } from './config.mjs';
import { comprobarVault } from './vault.mjs';

export const OBLIGATORIAS = ['lint', 'tipos', 'tests'];

export function comprobar(raiz, modo = 'ci') {
  const config = leerConfig(raiz);
  const resultados = [];
  const completo = config.nivel === 'completo';
  const arq = comprobarArquitectura(raiz, config);
  if (!arq.capas) resultados.push({ nombre: 'arquitectura', estado: completo ? 'falla' : 'aviso', salida: 'No hay capas declaradas en andamio.json' });
  else resultados.push({ nombre: 'arquitectura', estado: arq.errores.length ? 'falla' : 'bien', salida: arq.errores.join('\n') });
  const vault = comprobarVault(join(raiz, 'vault'));
  resultados.push({ nombre: 'vault', estado: vault.length ? 'falla' : 'bien', salida: vault.join('\n') });

  for (const nombre of OBLIGATORIAS) {
    const c = config.comprobaciones.find((x) => x.nombre === nombre);
    if (c?.orden || c?.no_aplica) continue;
    resultados.push({ nombre, estado: completo ? 'falla' : 'aviso', salida: 'Sin configurar. Pon su orden en andamio.json, o «no_aplica» con el motivo.' });
  }
  for (const c of config.comprobaciones) {
    if (!c.orden) continue;
    if (modo === 'rapido' && !c.rapido) continue;
    // La orden sale de andamio.json, versionado y tan de fiar como los scripts de package.json.
    // Hace falta el shell: en Windows, npm.cmd no se puede lanzar sin él desde Node 18.20.2.
    const r = spawnSync(c.orden, { cwd: raiz, shell: true, encoding: 'utf8', timeout: (c.segundos ?? 900) * 1000, maxBuffer: 64 * 1024 * 1024 }); // nosemgrep: javascript.lang.security.audit.spawn-shell-true.spawn-shell-true
    const salida = `${r.stdout ?? ''}${r.stderr ?? ''}${r.error ? `\n${r.error.message}` : ''}`.trim();
    resultados.push({ nombre: c.nombre, estado: r.status === 0 ? 'bien' : 'falla', salida });
  }
  return resultados;
}

export function resumen(resultados, max = 4000) {
  return resultados
    .map((r) => `${{ bien: 'BIEN ', falla: 'FALLA', aviso: 'AVISO' }[r.estado]}  ${r.nombre}` + (r.estado === 'bien' || !r.salida ? '' : `\n${r.salida.slice(-max)}`))
    .join('\n');
}

if (esPrincipal(import.meta.url)) {
  const modo = process.argv[2] ?? 'ci';
  if (!['rapido', 'ci'].includes(modo)) {
    console.error('Uso: node .andamio/comprobar.mjs [rapido|ci]');
    process.exit(2);
  }
  const r = comprobar(raizOSalir(), modo);
  console.log(resumen(r));
  process.exit(r.some((x) => x.estado === 'falla') ? 1 : 0);
}
