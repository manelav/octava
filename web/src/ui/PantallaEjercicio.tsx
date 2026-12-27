import { useState } from 'react';
import { empezar, jugar, pista, turno, type Ejercicio } from '../dominio/ejercicio';
import { Cabecera } from './Cabecera';
import { Tablero } from './Tablero';
import type { Textos } from './textos';

interface Props {
  ejercicio: Ejercicio;
  titulo: string;
  avance: { indice: number; total: number } | null;
  esUltimo: boolean;
  /** Si lo que se falla vuelve otro día. */
  seRepasa: boolean;
  rotulo: string;
  t: Textos;
  /** Devuelve las monedas ganadas. */
  alResolver: (e: Ejercicio, limpio: boolean) => number;
  alSeguir: () => void;
  alVolver: () => void;
}

export function PantallaEjercicio({ ejercicio, titulo, avance, esUltimo, seRepasa, rotulo, t, alResolver, alSeguir, alVolver }: Props) {
  const [posicion, setPosicion] = useState(() => empezar(ejercicio));
  const [aviso, setAviso] = useState<{ tono: '' | 'mal' | 'bien'; texto: string }>({ tono: '', texto: t.toca });
  const [limpio, setLimpio] = useState(true);
  const [pistas, setPistas] = useState(0);
  const [premio, setPremio] = useState(0);
  const abajo = turno(ejercicio.fen);
  const { resuelto } = posicion;

  const mover = (desde: string, hasta: string) => {
    const r = jugar(ejercicio, posicion, desde, hasta);
    if (r.tipo === 'ilegal') return;
    if (r.tipo === 'fallo') {
      setLimpio(false);
      setAviso({ tono: 'mal', texto: t.fallos[r.motivo] });
      return;
    }
    setPosicion(r.posicion);
    setPistas(0);
    if (!r.posicion.resuelto) {
      setAviso({ tono: '', texto: t.bienSigue });
      return;
    }
    setPremio(alResolver(ejercicio, limpio));
    setAviso({ tono: 'bien', texto: t.ideas[ejercicio.tema] ?? t.ideas.advantage ?? '' });
  };
  const pedirPista = () => {
    setLimpio(false);
    setPistas(pistas + 1);
    setAviso({ tono: '', texto: pistas === 0 ? t.pistaPieza : t.pistaDestino });
  };

  return (
    <main className="ejercicio">
      <Cabecera t={t} alVolver={alVolver}>
        {avance && <progress max={avance.total} value={avance.indice + (resuelto ? 1 : 0)} aria-label={t.de(avance.indice + 1, avance.total)} />}
        <strong>{rotulo}</strong>
      </Cabecera>
      <div className="enunciado">
        <h1>{titulo}</h1>
        <p>{t.mueven[abajo]}</p>
      </div>
      <Tablero fen={posicion.fen} t={t} abajo={abajo} bloqueado={resuelto} ultima={posicion.ultima} marcadas={pista(ejercicio, posicion, pistas)} alMover={mover} />
      <div className="mando">
        <div role="status" className={`aviso ${aviso.tono}`}>
          <p>{aviso.texto}</p>
          {resuelto && (premio > 0 || (seRepasa && !limpio)) && (
            <p className="extra">
              {premio > 0 && <strong>{t.premio(premio)}</strong>} {seRepasa && !limpio && t.volvera}
            </p>
          )}
        </div>
        {resuelto ? (
          <button type="button" className="principal" onClick={alSeguir}>
            {esUltimo ? t.terminar : t.siguiente}
          </button>
        ) : (
          <button type="button" className="secundario" disabled={pistas > 1} onClick={pedirPista}>
            {pistas ? t.otraPista : t.pista}
          </button>
        )}
      </div>
    </main>
  );
}
