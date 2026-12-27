import { useState } from 'react';
import { destinos, turno } from '../dominio/ejercicio';
import { Pieza } from './Pieza';
import type { Textos } from './textos';

interface Casilla {
  nombre: string;
  clara: boolean;
  pieza?: { tipo: string; color: 'w' | 'b' };
}

export function casillas(fen: string): Casilla[] {
  const res: Casilla[] = [];
  (fen.split(' ')[0] ?? '').split('/').forEach((fila, y) => {
    let x = 0;
    for (const c of fila) {
      const huecos = Number(c) || 1;
      for (let i = 0; i < huecos; i++, x++) {
        const casilla: Casilla = { nombre: `${'abcdefgh'[x] ?? ''}${String(8 - y)}`, clara: (x + y) % 2 === 0 };
        if (!Number(c)) casilla.pieza = { tipo: c.toLowerCase(), color: c === c.toUpperCase() ? 'w' : 'b' };
        res.push(casilla);
      }
    }
  });
  return res;
}

interface Props {
  fen: string;
  t: Textos;
  /** El color que se ve abajo. */
  abajo: 'w' | 'b';
  bloqueado: boolean;
  ultima: string;
  marcadas: readonly string[];
  alMover: (desde: string, hasta: string) => void;
}

export function Tablero({ fen, t, abajo, bloqueado, ultima, marcadas, alMover }: Props) {
  const [elegida, setElegida] = useState<string | null>(null);
  const posibles = elegida ? destinos(fen, elegida) : [];
  const mueve = turno(fen);
  const todas = abajo === 'w' ? casillas(fen) : casillas(fen).reverse();

  const tocar = (c: Casilla) => {
    if (bloqueado) return;
    if (elegida && posibles.includes(c.nombre)) {
      setElegida(null);
      alMover(elegida, c.nombre);
    } else setElegida(c.pieza?.color === mueve && c.nombre !== elegida ? c.nombre : null);
  };
  const clases = (c: Casilla) =>
    [
      'casilla',
      c.clara ? 'clara' : 'oscura',
      (ultima.startsWith(c.nombre) || ultima.endsWith(c.nombre)) && 'reciente',
      marcadas.includes(c.nombre) && 'marcada',
      c.nombre === elegida && 'elegida',
      posibles.includes(c.nombre) && 'posible',
    ]
      .filter(Boolean)
      .join(' ');

  return (
    <div className="tablero" role="group" aria-label={t.tablero}>
      {todas.map((c, i) => (
        <button
          key={c.nombre}
          type="button"
          aria-disabled={bloqueado}
          aria-pressed={c.nombre === elegida}
          aria-label={`${c.nombre}, ${c.pieza ? t.pieza(c.pieza.tipo, c.pieza.color) : t.vacia}${posibles.includes(c.nombre) ? `, ${t.posible}` : ''}`}
          className={clases(c)}
          onClick={() => {
            tocar(c);
          }}
        >
          {i % 8 === 0 && <span className="coordenada fila-n">{c.nombre[1]}</span>}
          {i >= 56 && <span className="coordenada columna-n">{c.nombre[0]}</span>}
          {c.pieza && <Pieza tipo={c.pieza.tipo} clase={c.pieza.color === 'w' ? 'blanca' : 'negra'} />}
        </button>
      ))}
    </div>
  );
}
