import { useState } from 'react';
import { empezar, jugar, type Ejercicio } from '../dominio/ejercicio';
import { Tablero } from './Tablero';
import type { Textos } from './textos';

interface Props {
  ejercicio: Ejercicio;
  indice: number;
  total: number;
  t: Textos;
  alResolver: (id: string) => void;
  alSeguir: () => void;
  alVolver: () => void;
}

export function PantallaEjercicio({ ejercicio, indice, total, t, alResolver, alSeguir, alVolver }: Props) {
  const [posicion, setPosicion] = useState(() => empezar(ejercicio));
  const [fallo, setFallo] = useState(false);
  const texto = t.ejercicios[ejercicio.id];

  const mover = (desde: string, hasta: string) => {
    const r = jugar(ejercicio, posicion, desde, hasta);
    setFallo(r.tipo === 'fallo');
    if (r.tipo !== 'acierto') return;
    setPosicion(r.posicion);
    if (r.posicion.resuelto) alResolver(ejercicio.id);
  };

  return (
    <main className="ejercicio">
      <header>
        <button type="button" className="volver" aria-label={t.volver} onClick={alVolver}>
          <svg aria-hidden="true" viewBox="0 0 20 20">
            <path d="M12.5 4l-6 6 6 6" />
          </svg>
        </button>
        <progress max={total} value={indice + (posicion.resuelto ? 1 : 0)} aria-label={t.de(indice + 1, total)} />
        <strong>{t.de(indice + 1, total)}</strong>
      </header>
      <h1>{texto?.titulo}</h1>
      <Tablero fen={posicion.fen} t={t} bloqueado={posicion.resuelto} alMover={mover} />
      <p role="status" className={`aviso ${posicion.resuelto ? 'bien' : fallo ? 'mal' : ''}`}>
        {posicion.resuelto ? texto?.bien : fallo ? t.casi : t.toca}
      </p>
      {posicion.resuelto && (
        <button type="button" className="principal" onClick={alSeguir}>
          {indice + 1 < total ? t.siguiente : t.terminar}
        </button>
      )}
    </main>
  );
}
