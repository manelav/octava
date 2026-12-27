import { useEffect, useRef, useState } from 'react';
import { empezarLinea, fenAntes, jugarLinea, tuya, type Linea } from '../dominio/apertura';
import { describir } from '../dominio/partida';
import { Cabecera } from './Cabecera';
import { Tablero } from './Tablero';
import type { Textos } from './textos';

interface Props {
  linea: Linea;
  /** Las sabidas empiezan directamente sin ayuda. */
  sabida: boolean;
  t: Textos;
  /** Se llama en cada fallo sin ayuda, para que cuente aunque se salga a medias. */
  alFallar: () => void;
  /** Se llama al acabar una pasada sin ayuda. Devuelve las monedas ganadas. */
  alAcabar: (limpia: boolean) => number;
  alVolver: () => void;
}

export function PantallaLinea({ linea, sabida, t, alFallar, alAcabar, alVolver }: Props) {
  const textos = t.aperturas;
  const [conAyuda, setConAyuda] = useState(!sabida);
  const [posicion, setPosicion] = useState(() => empezarLinea(linea));
  const [fallos, setFallos] = useState(0);
  /** Fallos en la jugada que toca ahora. */
  const [aqui, setAqui] = useState(0);
  const [premio, setPremio] = useState(0);
  const pantalla = useRef<HTMLElement>(null);
  const { acabada, paso } = posicion;
  const toca = tuya(linea, posicion);
  const anterior = linea.jugadas[paso - 1];
  const suya = paso > 0 && !acabada ? anterior : undefined;

  // El botón que se acaba de pulsar desaparece: sin esto, el teclado y el lector de pantalla se pierden.
  const montada = useRef(false);
  useEffect(() => {
    if (acabada) pantalla.current?.querySelector<HTMLElement>('.mando .principal')?.focus();
    else if (montada.current) pantalla.current?.querySelector<HTMLElement>('h1')?.focus();
    montada.current = true;
  }, [acabada]);

  const repetir = (ayuda: boolean) => {
    setConAyuda(ayuda);
    setPosicion(empezarLinea(linea));
    setFallos(0);
    setAqui(0);
    setPremio(0);
  };
  const mover = (desde: string, hasta: string) => {
    const r = jugarLinea(linea, posicion, desde, hasta);
    if (r.tipo === 'ilegal') return;
    if (r.tipo === 'otra') {
      setAqui(aqui + 1);
      setFallos(fallos + 1);
      if (!conAyuda) alFallar();
      return;
    }
    setAqui(0);
    setPosicion(r.posicion);
    if (r.posicion.acabada && !conAyuda) setPremio(alAcabar(fallos === 0));
  };

  const contar = (jugada: string, atras: number) => t.contar(describir(fenAntes(linea, atras), jugada));
  const deRival = suya ? textos.rival(contar(suya, paso - 1)) : '';
  // Con ayuda se marca siempre; sin ella, solo tras un segundo fallo en la misma jugada.
  const marcar = toca && (conAyuda || aqui > 1);

  return (
    <main ref={pantalla} className="ejercicio linea">
      <Cabecera t={t} alVolver={alVolver}>
        <progress max={linea.jugadas.length} value={acabada ? linea.jugadas.length : paso} aria-label={textos.avance} />
        <strong>{conAyuda ? textos.aprendiendo : textos.sinAyuda}</strong>
      </Cabecera>
      <div className="enunciado">
        <h1 tabIndex={-1}>{textos.lineas[linea.id]?.nombre}</h1>
      </div>
      <Tablero fen={posicion.fen} t={t} abajo={linea.color} bloqueado={acabada} ultima={anterior?.slice(0, 4) ?? ''} marcadas={marcar ? [toca.jugada.slice(0, 2), toca.jugada.slice(2, 4)] : []} alMover={mover} />
      <div className="mando">
        <div role="status" className={`aviso ${aqui > 0 ? 'mal' : acabada ? 'bien' : ''}`}>
          {acabada ? (
            <>
              <p>{conAyuda ? textos.finAyuda : fallos === 0 ? textos.finLimpia : textos.finFallos(fallos)}</p>
              {premio > 0 && (
                <p className="extra">
                  <strong>{t.premio(premio)}</strong>
                </p>
              )}
            </>
          ) : aqui > 0 ? (
            // La clave cambia con cada fallo para que el lector de pantalla lo repita.
            <div key={fallos}>
              <p>
                {textos.otra} {marcar && toca && textos.era(contar(toca.jugada, paso))}
              </p>
              {marcar && toca && <p className="extra">{textos.ideas[toca.idea]}</p>}
            </div>
          ) : conAyuda && toca ? (
            <>
              <p>
                {deRival} <strong>{textos.mueve(contar(toca.jugada, paso))}</strong>
              </p>
              <p className="extra">{textos.ideas[toca.idea]}</p>
            </>
          ) : (
            <p>
              {deRival} {textos.queJuegas}
            </p>
          )}
        </div>
        {acabada && (
          <div className="opciones">
            <button
                type="button"
                className="secundario"
                onClick={() => {
                  if (conAyuda || fallos > 0) repetir(true);
                  else alVolver();
                }}
              >
                {conAyuda || fallos > 0 ? textos.verOtraVez : textos.masLineas}
              </button>
            <button
              type="button"
              className="principal"
              onClick={() => {
                repetir(false);
              }}
            >
              {conAyuda ? textos.ahoraTu : textos.repetir}
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
