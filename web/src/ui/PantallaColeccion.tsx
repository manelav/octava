import { useEffect, useRef, useState } from 'react';
import { COSMETICOS, type Aspecto } from '../contenido/cosmeticos';
import type { Progreso } from '../dominio/progreso';
import { PRECIO, garantias, posee, probabilidades, type Clase } from '../dominio/recompensas';
import { Cabecera } from './Cabecera';
import { Pieza } from './Pieza';
import { puesto, variablesDe } from './aspecto';
import type { Textos } from './textos';

interface Props {
  progreso: Progreso;
  t: Textos;
  /** Null si no se ha podido tirar. */
  alTirar: () => Aspecto | null;
  alPoner: (a: Aspecto) => void;
  alVolver: () => void;
}

const CLASES: readonly Clase[] = ['tablero', 'fondo', 'piezas'];
const SORTEO = COSMETICOS.filter((c) => c.rareza !== 'base' && c.rareza !== 'botin');

function Muestra({ a }: { a: Aspecto }) {
  return (
    <span className={`muestra muestra-${a.clase}`} style={variablesDe(a)}>
      {a.clase === 'piezas' ? (
        <>
          <Pieza tipo="n" clase="blanca" dibujo={a.dibujo ?? 'clasico'} />
          <Pieza tipo="q" clase="negra" dibujo={a.dibujo ?? 'clasico'} />
        </>
      ) : (
        [0, 1, 2, 3].map((i) => <span key={i} />)
      )}
    </span>
  );
}

export function PantallaColeccion({ progreso, t, alTirar, alPoner, alVolver }: Props) {
  const [ganado, setGanado] = useState<Aspecto | null>(null);
  const sorteo = useRef<HTMLElement>(null);
  const primera = useRef(true);
  useEffect(() => {
    // Al cambiar de tirada a premio y al revés desaparece el botón pulsado: el foco se queda en este bloque.
    if (primera.current) primera.current = false;
    else sorteo.current?.focus();
  }, [ganado]);
  const textos = t.coleccion;
  const prob = probabilidades(progreso, COSMETICOS);
  const asegurado = garantias(progreso, COSMETICOS);
  const ganados = SORTEO.filter((c) => posee(progreso, c)).length;
  const completa = ganados === SORTEO.length;
  const enUso = CLASES.map((c) => puesto(progreso, c).id);
  const porciento = (x: number) => `${String(Math.round(x * 100))} %`;

  return (
    <main className="coleccion">
      <Cabecera t={t} alVolver={alVolver}>
        <h1>{textos.titulo}</h1>
        <strong>{t.monedas(progreso.monedas)}</strong>
      </Cabecera>

      <section ref={sorteo} tabIndex={-1} className="sorteo" aria-live="polite" aria-label={ganado ? textos.hasGanado : textos.tirar}>
        {ganado ? (
          <div key={ganado.id} className={`premiado ${ganado.rareza}`}>
            <p>{textos.hasGanado}</p>
            <Muestra a={ganado} />
            <h2>{t.cosmeticos[ganado.id]}</h2>
            <p>{textos.rarezas[ganado.rareza]}</p>
            <div className="opciones">
              <button
                type="button"
                className="secundario"
                onClick={() => {
                  setGanado(null);
                }}
              >
                {textos.ahoraNo}
              </button>
              <button
                type="button"
                className="principal"
                onClick={() => {
                  alPoner(ganado);
                  setGanado(null);
                }}
              >
                {textos.ponermelo}
              </button>
            </div>
          </div>
        ) : completa ? (
          <p>{textos.completa}</p>
        ) : (
          <>
            <button
              type="button"
              className="principal"
              disabled={progreso.monedas < PRECIO}
              onClick={() => {
                setGanado(alTirar());
              }}
            >
              {textos.tirar}
            </button>
            <p>{progreso.monedas < PRECIO ? textos.faltan(PRECIO - progreso.monedas) : textos.llevas(ganados, SORTEO.length)}</p>
            <h2>{textos.probabilidades}</h2>
            <dl>
              {(['comun', 'raro', 'legendario'] as const).map((r) => (
                <div key={r}>
                  <dt>{textos.rarezas[r]}</dt>
                  <dd>{porciento(prob[r])}</dd>
                </div>
              ))}
            </dl>
            {asegurado.raro !== null && (
              <p>
                {textos.raroEn(asegurado.raro)} {asegurado.legendario !== null && textos.legendarioEn(asegurado.legendario)}
              </p>
            )}
            <p>{textos.sinDinero}</p>
          </>
        )}
      </section>

      {CLASES.map((clase) => (
        <section key={clase} className="estante">
          <h2>{textos.clases[clase]}</h2>
          <ul>
            {COSMETICOS.filter((c) => c.clase === clase).map((c) => {
              const mio = posee(progreso, c);
              const usado = enUso.includes(c.id);
              const pie = usado ? textos.puesto : !mio && c.jefe !== undefined ? textos.vence(t.jefes[c.jefe - 1] ?? '') : textos.rarezas[c.rareza];
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    disabled={!mio}
                    aria-pressed={usado}
                    onClick={() => {
                      alPoner(c);
                    }}
                  >
                    <Muestra a={c} />
                    <strong>{t.cosmeticos[c.id]}</strong> <span>{pie}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </main>
  );
}
