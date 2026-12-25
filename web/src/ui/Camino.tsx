import { estadoMundo, pendientes, type Mundo, type Progreso } from '../dominio/camino';
import { Pieza } from './Pieza';
import type { Textos } from './textos';

export function Camino({ mundos, progreso, t, alEntrenar }: { mundos: readonly Mundo[]; progreso: Progreso; t: Textos; alEntrenar: (m: Mundo) => void }) {
  const actual = mundos.find((m) => estadoMundo(m, progreso) !== 'superado') ?? mundos.at(-1);
  if (!actual) return null;
  const listo = estadoMundo(actual, progreso) === 'jefe-listo';
  const nombre = (m: Mundo) => t.mundos[m.numero - 1] ?? '';
  const jefe = t.jefes[actual.numero - 1] ?? '';
  return (
    <main className="camino">
      <header>
        <p>{t.fila(actual.numero)}</p>
        <h1>{nombre(actual)}</h1>
      </header>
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
          {listo ? t.repasar : t.entrenar}
        </button>
      </footer>
    </main>
  );
}
