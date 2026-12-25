import { useState } from 'react';
import { destinos } from '../dominio/ejercicio';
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
        const casilla: Casilla = { nombre: `${'abcdefgh'[x] ?? ''}${8 - y}`, clara: (x + y) % 2 === 0 };
        if (!Number(c)) casilla.pieza = { tipo: c.toLowerCase(), color: c === c.toUpperCase() ? 'w' : 'b' };
        res.push(casilla);
      }
    }
  });
  return res;
}

export function Tablero({ fen, t, bloqueado, alMover }: { fen: string; t: Textos; bloqueado: boolean; alMover: (desde: string, hasta: string) => void }) {
  const [elegida, setElegida] = useState<string | null>(null);
  const posibles = elegida ? destinos(fen, elegida) : [];
  const turno = fen.split(' ')[1];

  const tocar = (c: Casilla) => {
    if (elegida && posibles.includes(c.nombre)) {
      setElegida(null);
      alMover(elegida, c.nombre);
    } else setElegida(c.pieza?.color === turno && c.nombre !== elegida ? c.nombre : null);
  };

  return (
    <div className="tablero" role="group" aria-label={t.tablero}>
      {casillas(fen).map((c) => (
        <button
          key={c.nombre}
          type="button"
          disabled={bloqueado}
          aria-pressed={c.nombre === elegida}
          aria-label={`${c.nombre}, ${c.pieza ? `${t.piezas[c.pieza.tipo] ?? ''} ${t.color[c.pieza.color] ?? ''}` : t.vacia}`}
          className={`casilla ${c.clara ? 'clara' : 'oscura'} ${c.nombre === elegida ? 'elegida' : ''} ${posibles.includes(c.nombre) ? 'posible' : ''}`}
          onClick={() => {
            tocar(c);
          }}
        >
          {c.pieza && <Pieza tipo={c.pieza.tipo} clase={c.pieza.color === 'w' ? 'blanca' : 'negra'} />}
        </button>
      ))}
    </div>
  );
}
