import { estadoMundo, pendientes, type Mundo } from '../dominio/camino';
import { paraHoy } from '../dominio/practica';
import type { Progreso } from '../dominio/progreso';
import { Pieza } from './Pieza';
import type { Textos } from './textos';

interface Props {
  mundos: readonly Mundo[];
  progreso: Progreso;
  hoy: string;
  t: Textos;
  alEntrenar: (m: Mundo) => void;
  alAbrir: (modo: 'dia' | 'libre' | 'repaso') => void;
}

export function Camino({ mundos, progreso, hoy, t, alEntrenar, alAbrir }: Props) {
  const actual = mundos.find((m) => estadoMundo(m, progreso) !== 'superado') ?? mundos.at(-1);
  if (!actual) return null;
  const listo = estadoMundo(actual, progreso) === 'jefe-listo';
  const nombre = (m: Mundo) => t.mundos[m.numero - 1] ?? '';
  const jefe = t.jefes[actual.numero - 1] ?? '';
  const repasos = paraHoy(progreso, hoy).length;
  const diaHecho = progreso.dia === hoy;
  const atajos = [
    { modo: 'dia', titulo: t.dia, detalle: diaHecho ? t.diaHecho : t.diaPendiente, cerrado: diaHecho },
    { modo: 'libre', titulo: t.libre, detalle: t.libreDetalle, cerrado: false },
    { modo: 'repaso', titulo: t.repaso, detalle: t.repasoDetalle(repasos), cerrado: repasos === 0 },
  ] as const;
  return (
    <main className="camino">
      <header>
        <div>
          <p>{t.fila(actual.numero)}</p>
          <h1>{nombre(actual)}</h1>
        </div>
        <p className="cuentas">
          <strong>{t.monedas(progreso.monedas)}</strong>
          <span>{t.nivel(progreso.nivel)}</span>
        </p>
      </header>
      <ul className="atajos">
        {atajos.map((a) => (
          <li key={a.modo}>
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
          const aqui = m === actual;
          return (
            <li key={m.numero} className={`fila ${estadoMundo(m, progreso)} ${aqui ? 'aqui' : ''} ${m.numero % 2 ? 'impar' : 'par'}`} aria-current={aqui ? 'step' : undefined}>
              <div className="escaque">
                {aqui && <Pieza tipo="p" clase="blanca" />}
                {!aqui && m.numero === mundos.length && <Pieza tipo="q" clase="meta" />}
              </div>
              <div className="rotulo">
                <strong>{nombre(m)}</strong>
                {aqui && <p>{listo ? t.listo(jefe) : t.faltan(pendientes(m, progreso).length, jefe)}</p>}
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
          onClick={() => {
            alEntrenar(actual);
          }}
        >
          {listo ? t.volverAHacer : t.entrenar}
        </button>
      </footer>
    </main>
  );
}
