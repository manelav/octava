import { useEffect, useRef, useState } from 'react';
import type { Motor } from '../aplicacion/motor';
import { describir, deshacer, desenlace, estaEnJaque, esTuTurno, fenDe, mover, sinUltima, pideCoronar, puedeDeshacer, type Desenlace, type Partida } from '../dominio/partida';
import { comoMira, elegirJugada, type Perfil } from '../dominio/rival';
import { Cabecera } from './Cabecera';
import { Pieza } from './Pieza';
import { Retrato } from './Retrato';
import { Tablero } from './Tablero';
import type { Textos } from './textos';

interface Props {
  partida: Partida;
  perfil: Perfil;
  rival: string;
  saludo: string;
  motor: Motor;
  t: Textos;
  alJugar: (p: Partida) => void;
  alAcabar: (p: Partida, fin: Exclude<Desenlace, 'sigue'>) => void;
  alVolver: () => void;
}

const PROFUNDIDAD_PISTA = 12;
/** Para que se vea la jugada del rival en vez de aparecer de golpe. */
const PAUSA = 450;

export function PantallaDuelo({ partida, perfil, rival, saludo, motor, t, alJugar, alAcabar, alVolver }: Props) {
  const [pista, setPista] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [corona, setCorona] = useState<string | null>(null);
  const [rindiendose, setRindiendose] = useState(false);
  const [fallo, setFallo] = useState(false);
  const enPantalla = useRef(true);
  useEffect(() => {
    enPantalla.current = true;
    return () => {
      enPantalla.current = false;
    };
  }, []);
  const fen = fenDe(partida);
  const miTurno = esTuTurno(partida);
  const enJaque = miTurno && estaEnJaque(fen);

  const suJugada = partida.jugadas.length > 1 ? partida.jugadas.at(-1) : undefined;
  const respondio = miTurno && suJugada ? describir(fenDe(sinUltima(partida)), suJugada) : null;

  const avanzar = (nueva: Partida) => {
    setPista(null);
    const fin = desenlace(nueva);
    if (fin === 'sigue') alJugar(nueva);
    else alAcabar(nueva, fin);
  };

  useEffect(() => {
    if (miTurno || fallo) return;
    let vigente = true;
    const pensar = async () => {
      const mira = comoMira(fen, perfil);
      try {
        const [candidatas] = await Promise.all([motor.analizar(fen, mira.profundidad, mira.variantes), new Promise((ok) => setTimeout(ok, PAUSA))]);
        if (!vigente) return;
        const jugada = elegirJugada(fen, candidatas, perfil, Math.random);
        const nueva = jugada === undefined ? null : mover(partida, jugada);
        if (nueva) avanzar(nueva);
        else setFallo(true);
      } catch {
        if (vigente) setFallo(true);
      }
    };
    void pensar();
    return () => {
      vigente = false;
    };
    // La posición decide cuándo piensa el rival; lo demás no cambia durante la partida.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen, miTurno, fallo]);

  const jugar = (desde: string, hasta: string) => {
    if (pideCoronar(fen, desde, hasta)) {
      setCorona(desde + hasta);
      return;
    }
    const nueva = mover(partida, desde + hasta);
    if (nueva) avanzar(nueva);
  };
  const pedirPista = async () => {
    // Se cobra al pedirla: si se guardara al llegar, pisaría lo que se haya jugado mientras tanto.
    setBuscando(true);
    alJugar({ ...partida, pistas: partida.pistas - 1 });
    const [mejor] = await motor.analizar(fen, PROFUNDIDAD_PISTA, 1).catch(() => []);
    if (!enPantalla.current) return;
    setBuscando(false);
    if (mejor) setPista(mejor.jugada);
    else {
      alJugar(partida);
      setFallo(true);
    }
  };

  const estado = fallo ? t.duelo.sinMotor : corona ? t.duelo.corona : rindiendose ? t.duelo.seguro : !miTurno ? t.duelo.piensa(rival) : pista ? t.duelo.esLaPista(t.contar(describir(fen, pista))) : respondio ? `${t.duelo.haJugado(rival, t.contar(respondio))} ${enJaque ? t.duelo.jaque : t.duelo.tuTurno}` : saludo;

  return (
    <main className="ejercicio duelo">
      <Cabecera t={t} alVolver={alVolver}>
        <Retrato jefe={partida.jefe} />
        <h1>{rival}</h1>
      </Cabecera>
      <Tablero fen={fen} t={t} abajo={partida.color} bloqueado={!miTurno || buscando || corona !== null || rindiendose || fallo} ultima={partida.jugadas.at(-1)?.slice(0, 4) ?? ''} marcadas={pista ? [pista.slice(0, 2), pista.slice(2, 4)] : []} alMover={jugar} />
      <div className="mando">
        <p role="status" className={`aviso ${enJaque || fallo ? 'mal' : ''}`}>
          {estado}
        </p>
        {fallo ? (
          <button
            type="button"
            className="principal"
            onClick={() => {
              setFallo(false);
            }}
          >
            {t.duelo.reintentar}
          </button>
        ) : corona ? (
          <div className="opciones">
            {['q', 'r', 'b', 'n'].map((tipo) => (
              <button
                key={tipo}
                type="button"
                className="secundario"
                aria-label={t.pieza(tipo, partida.color)}
                onClick={() => {
                  setCorona(null);
                  const nueva = mover(partida, corona + tipo);
                  if (nueva) avanzar(nueva);
                }}
              >
                <Pieza tipo={tipo} clase={partida.color === 'w' ? 'blanca' : 'negra'} />
              </button>
            ))}
          </div>
        ) : rindiendose ? (
          <div className="opciones">
            <button
              type="button"
              className="secundario"
              onClick={() => {
                setRindiendose(false);
              }}
            >
              {t.duelo.seguirJugando}
            </button>
            <button
              type="button"
              className="secundario peligro"
              onClick={() => {
                alAcabar(partida, 'pierdes');
              }}
            >
              {t.duelo.rendirse}
            </button>
          </div>
        ) : (
          <div className="opciones">
            <button
              type="button"
              className="secundario"
              disabled={!miTurno || buscando || pista !== null || partida.pistas === 0}
              onClick={() => {
                void pedirPista();
              }}
            >
              {t.duelo.pista(partida.pistas)}
            </button>
            <button
              type="button"
              className="secundario"
              disabled={buscando || !puedeDeshacer(partida)}
              onClick={() => {
                setPista(null);
                alJugar(deshacer(partida));
              }}
            >
              {t.duelo.deshacer(partida.deshacer)}
            </button>
            <button
              type="button"
              className="secundario"
              disabled={buscando}
              onClick={() => {
                setRindiendose(true);
              }}
            >
              {t.duelo.rendirse}
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
