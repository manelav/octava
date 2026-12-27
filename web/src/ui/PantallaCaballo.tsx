import { useEffect, useRef, useState } from 'react';
import { SEGUNDOS, empezarCaballo, saltar, saltos, type JuegoCaballo } from '../dominio/caballo';
import { Cabecera } from './Cabecera';
import { Pieza } from './Pieza';
import type { Textos } from './textos';

interface Props {
  yaCobrado: boolean;
  record: number;
  t: Textos;
  hoy: () => string;
  /** Devuelve las monedas ganadas. `dia` es el día en que empezó la ronda. */
  alAcabar: (capturas: number, dia: string) => number;
  alVolver: () => void;
}

const CASILLAS = Array.from({ length: 64 }, (_, i) => ({ nombre: `${'abcdefgh'[i % 8] ?? ''}${String(8 - Math.floor(i / 8))}`, clara: ((i % 8) + Math.floor(i / 8)) % 2 === 0 }));

type Fase = { tipo: 'antes' } | { tipo: 'jugando'; fin: number; dia: string } | { tipo: 'despues'; monedas: number; superado: boolean };

export function PantallaCaballo({ yaCobrado, record, t, hoy, alAcabar, alVolver }: Props) {
  const textos = t.caballo;
  const [fase, setFase] = useState<Fase>({ tipo: 'antes' });
  const [juego, setJuego] = useState<JuegoCaballo>(() => empezarCaballo(Math.random));
  const [quedan, setQuedan] = useState(SEGUNDOS);
  const jugando = fase.tipo === 'jugando';
  const posibles = jugando ? saltos(juego.caballo) : [];

  useEffect(() => {
    if (fase.tipo !== 'jugando') return;
    // Se mira el reloj en vez de contar avisos: con la pestaña en segundo plano llegan menos.
    const reloj = setInterval(() => {
      const s = Math.max(0, Math.ceil((fase.fin - performance.now()) / 1000));
      setQuedan(s);
      if (s === 0) setFase({ tipo: 'despues', monedas: alAcabar(juego.capturas, fase.dia), superado: juego.capturas > record });
    }, 200);
    return () => {
      clearInterval(reloj);
    };
  }, [fase, juego.capturas, record, alAcabar]);

  // Al empezar y al acabar desaparece el botón pulsado: el foco pasa al caballo o al resultado.
  const pantalla = useRef<HTMLElement>(null);
  useEffect(() => {
    if (fase.tipo === 'jugando') pantalla.current?.querySelector<HTMLElement>('.elegida')?.focus();
    if (fase.tipo === 'despues') pantalla.current?.querySelector<HTMLElement>('.mando .principal')?.focus();
  }, [fase.tipo]);
  /** Salir a mitad cierra la ronda: lo capturado cuenta. */
  const salir = () => {
    if (fase.tipo === 'jugando') alAcabar(juego.capturas, fase.dia);
    alVolver();
  };

  const empezar = () => {
    setJuego(empezarCaballo(Math.random));
    setQuedan(SEGUNDOS);
    setFase({ tipo: 'jugando', fin: performance.now() + SEGUNDOS * 1000, dia: hoy() });
  };
  const que = (c: string) => (c === juego.caballo ? t.pieza('n', 'w') : juego.peones.includes(c) ? t.pieza('p', 'b') : t.vacia);

  return (
    <main ref={pantalla} className="ejercicio caballo">
      <Cabecera t={t} alVolver={salir}>
        <h1>{textos.titulo}</h1>
        {jugando && (
          <strong role="timer" className="reloj">
            {textos.quedan(quedan)}
          </strong>
        )}
      </Cabecera>
      <div className="tablero" role="group" aria-label={t.tablero}>
        {CASILLAS.map((c) => (
          <button
            key={c.nombre}
            type="button"
            aria-disabled={!posibles.includes(c.nombre)}
            aria-label={`${c.nombre}, ${que(c.nombre)}`}
            className={`casilla ${c.clara ? 'clara' : 'oscura'} ${c.nombre === juego.caballo ? 'elegida' : ''} ${posibles.includes(c.nombre) ? 'posible' : ''}`}
            onClick={() => {
              if (jugando) setJuego((j) => saltar(j, c.nombre, Math.random));
            }}
          >
            {c.nombre === juego.caballo && <Pieza tipo="n" clase="blanca" />}
            {juego.peones.includes(c.nombre) && <Pieza tipo="p" clase="negra" />}
          </button>
        ))}
      </div>
      <div className="mando">
        <div role="status" className={`aviso ${fase.tipo === 'despues' ? 'bien' : ''}`}>
          {fase.tipo === 'antes' && (
            <>
              <p>{textos.reglas}</p>
              <p className="extra">{yaCobrado ? textos.soloRecord : textos.paga}</p>
            </>
          )}
          {jugando && <p>{textos.capturas(juego.capturas)}</p>}
          {fase.tipo === 'despues' && (
            <>
              <p>
                {textos.capturas(juego.capturas)}. {fase.superado ? textos.nuevoRecord : textos.record(record)}
              </p>
              {fase.monedas > 0 && (
                <p className="extra">
                  <strong>{t.premio(fase.monedas)}</strong>
                </p>
              )}
            </>
          )}
        </div>
        {!jugando && (
          <button type="button" className="principal" onClick={empezar}>
            {fase.tipo === 'antes' ? textos.empezar : textos.otra}
          </button>
        )}
      </div>
    </main>
  );
}
