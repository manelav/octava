import { LINEAS } from '../contenido/aperturas';
import { estadoLinea, tocanHoy } from '../dominio/apertura';
import { estadoMundo, mundoActual, pendientes, type Mundo } from '../dominio/camino';
import { paraHoy } from '../dominio/practica';
import type { Progreso } from '../dominio/progreso';
import { rachaVisible } from '../dominio/racha';
import { Pieza } from './Pieza';
import type { Textos } from './textos';

interface Props {
  mundos: readonly Mundo[];
  progreso: Progreso;
  hoy: string;
  t: Textos;
  alContinuar: () => void;
  alAbrir: (que: 'dia' | 'libre' | 'repaso' | 'caballo' | 'coleccion' | 'aperturas') => void;
}

export function Camino({ mundos, progreso, hoy, t, alContinuar, alAbrir }: Props) {
  const actual = mundoActual(mundos, progreso);
  const aqui = actual ?? mundos.at(-1);
  const nombre = (m: Mundo) => t.mundos[m.numero - 1] ?? '';
  const jefe = t.jefes[(actual?.numero ?? 0) - 1] ?? '';
  const estado = actual && estadoMundo(actual, progreso);
  const aMedias = progreso.partida !== null;
  const siguiente = !actual
    ? { titulo: t.infinito, texto: t.infinitoDetalle(progreso.seguidas, progreso.record), boton: aMedias ? t.seguirPartida : t.jugarInfinito(progreso.seguidas + 1) }
    : estado === 'jefe-listo'
      ? { titulo: nombre(actual), texto: aMedias ? t.seguir(jefe) : t.listo(jefe), boton: aMedias ? t.seguirPartida : t.retar(jefe) }
      : estado === 'derrota'
        ? { titulo: nombre(actual), texto: t.porAnalizar(jefe), boton: t.verErrores }
      : estado === 'revancha'
        ? { titulo: nombre(actual), texto: t.prepara(progreso.revancha.length, jefe), boton: t.prepararRevancha }
        : { titulo: nombre(actual), texto: t.faltan(pendientes(actual, progreso).length, jefe), boton: t.entrenar };
  const repasos = paraHoy(progreso, hoy).length;
  const lineas = tocanHoy(progreso, LINEAS, hoy);
  const sabidas = LINEAS.filter((l) => estadoLinea(progreso, l.id, hoy) !== 'nueva').length;
  const diaHecho = progreso.dia === hoy;
  const atajos = [
    { modo: 'dia', titulo: t.dia, detalle: diaHecho ? t.diaHecho : t.diaPendiente, cerrado: diaHecho, toca: false },
    { modo: 'libre', titulo: t.libre, detalle: t.libreDetalle, cerrado: false, toca: false },
    { modo: 'repaso', titulo: t.repaso, detalle: t.repasoDetalle(repasos), cerrado: repasos === 0, toca: repasos > 0 },
    { modo: 'caballo', titulo: t.caballo.atajo, detalle: progreso.caballo.dia === hoy ? t.caballo.hecho(progreso.caballo.record) : t.caballo.pendiente, cerrado: false, toca: false },
    { modo: 'aperturas', titulo: t.aperturas.titulo, detalle: t.aperturas.detalle(sabidas, LINEAS.length, lineas), cerrado: false, toca: lineas > 0 },
  ] as const;
  return (
    <main className="camino">
      <header>
        <div>
          <p>{t.fila(aqui?.numero ?? 1)}</p>
          <h1>{siguiente.titulo}</h1>
          <p>
            {t.nivel(progreso.nivel)} · {t.racha(rachaVisible(progreso, hoy))}
          </p>
        </div>
        <button
          type="button"
          className="cuentas"
          onClick={() => {
            alAbrir('coleccion');
          }}
        >
          <strong>{t.monedas(progreso.monedas)}</strong> <span>{t.coleccion.titulo}</span>
        </button>
      </header>
      <ul className="atajos">
        {atajos.map((a) => (
          <li key={a.modo} className={a.toca ? 'pendiente' : undefined}>
            <button
              type="button"
              disabled={a.cerrado}
              onClick={() => {
                alAbrir(a.modo);
              }}
            >
              <strong>{a.titulo}</strong> <span>{a.detalle}</span>
            </button>
          </li>
        ))}
      </ul>
      <ol reversed className="filas">
        {[...mundos].reverse().map((m) => {
          const esAqui = m === aqui;
          return (
            <li key={m.numero} className={`fila ${estadoMundo(m, progreso)} ${esAqui ? 'aqui' : ''} ${m.numero % 2 ? 'impar' : 'par'}`} aria-current={esAqui ? 'step' : undefined}>
              <div className="escaque">
                {esAqui && <Pieza tipo={actual ? 'p' : 'q'} clase="blanca" />}
                {!esAqui && m.numero === mundos.length && <Pieza tipo="q" clase="meta" />}
              </div>
              <div className="rotulo">
                <strong>{nombre(m)}</strong>
                {esAqui && <p>{siguiente.texto}</p>}
              </div>
              <span className="numero">{m.numero}</span>
            </li>
          );
        })}
      </ol>
      <footer>
        <button
          type="button"
          className="principal"
          onClick={alContinuar}
        >
          {siguiente.boton}
        </button>
      </footer>
    </main>
  );
}
