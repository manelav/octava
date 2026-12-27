import { useEffect, useState } from 'react';
import type { Motor } from '../aplicacion/motor';
import { buscarErrores, describir, type Desenlace, type Fallo, type Partida } from '../dominio/partida';
import { Cabecera } from './Cabecera';
import { Retrato } from './Retrato';
import type { Textos } from './textos';

interface Props {
  partida: Partida;
  fin: Exclude<Desenlace, 'sigue'>;
  rival: string;
  detalle: string;
  premio: number;
  motor: Motor;
  t: Textos;
  alAnalizar: (errores: readonly Fallo[]) => void;
  alVolver: () => void;
}

const PROFUNDIDAD = 12;

export function PantallaResultado({ partida, fin, rival, detalle, premio, motor, t, alAnalizar, alVolver }: Props) {
  const [avance, setAvance] = useState(0);
  const [intento, setIntento] = useState(0);
  const [errores, setErrores] = useState<readonly Fallo[] | 'sin-analisis' | null>(null);

  useEffect(() => {
    let vigente = true;
    buscarErrores(
      partida,
      (fen, variantes) => (vigente ? motor.analizar(fen, PROFUNDIDAD, variantes) : Promise.reject(new Error('cancelado'))),
      (parte) => {
        if (vigente) setAvance(parte);
      },
    ).then(
      (lista) => {
        if (!vigente) return;
        setErrores(lista);
        alAnalizar(lista);
      },
      () => {
        if (vigente) setErrores('sin-analisis');
      },
    );
    return () => {
      vigente = false;
    };
    // Una partida acabada se analiza una sola vez, salvo que se pida repetir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intento]);

  return (
    <main className={`resultado ${fin}`}>
      <Cabecera t={t} alVolver={alVolver} />
      <section className="cartel">
        <Retrato jefe={partida.jefe} />
        <h1>{fin === 'ganas' ? t.duelo.ganas(rival) : fin === 'pierdes' ? t.duelo.pierdes(rival) : t.duelo.tablas}</h1>
        {premio > 0 && <strong className="premio">{t.premio(premio)}</strong>}
        <p>{detalle}</p>
      </section>
      <section className="momentos" aria-live="polite">
        {errores === null ? (
          <>
            <p>{t.duelo.analiza}</p>
            <progress max={1} value={avance} aria-label={t.duelo.analiza} />
          </>
        ) : errores === 'sin-analisis' ? (
          <>
            <p>{t.duelo.sinAnalisis}</p>
            <button
              type="button"
              className="secundario"
              onClick={() => {
                setErrores(null);
                setIntento(intento + 1);
              }}
            >
              {t.duelo.reintentar}
            </button>
          </>
        ) : errores.length === 0 ? (
          <p>{t.duelo.limpia}</p>
        ) : (
          <>
            <h2>{t.duelo.momentos}</h2>
            <ul>
              {errores.map((e) => (
                <li key={e.fen}>
                  <p>{t.duelo.jugada(e.numero, t.contar(describir(e.fen, e.jugada)), t.contar(describir(e.fen, e.mejor)))}</p>
                  <p>{t.duelo.motivos[e.motivo]}</p>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      <button type="button" className="principal" disabled={errores === null} onClick={alVolver}>
        {t.terminar}
      </button>
    </main>
  );
}
