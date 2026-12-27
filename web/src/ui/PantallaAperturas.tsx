import { APERTURAS } from '../contenido/aperturas';
import { estadoLinea, type Linea } from '../dominio/apertura';
import type { Progreso } from '../dominio/progreso';
import { Cabecera } from './Cabecera';
import { Pieza } from './Pieza';
import type { Textos } from './textos';

interface Props {
  progreso: Progreso;
  hoy: string;
  t: Textos;
  alAbrir: (l: Linea) => void;
  alVolver: () => void;
}

export function PantallaAperturas({ progreso, hoy, t, alAbrir, alVolver }: Props) {
  const textos = t.aperturas;
  return (
    <main className="coleccion aperturas">
      <Cabecera t={t} alVolver={alVolver}>
        <h1>{textos.titulo}</h1>
      </Cabecera>
      <p>{textos.intro}</p>
      {APERTURAS.map((a) => (
        <section key={a.id}>
          <h2>
            <Pieza tipo="p" clase={a.lineas[0]?.color === 'b' ? 'negra' : 'blanca'} />
            {textos.nombres[a.id]}
          </h2>
          <ul>
            {a.lineas.map((l) => {
              const estado = estadoLinea(progreso, l.id, hoy);
              return (
                <li key={l.id}>
                  <button
                    type="button"
                    onClick={() => {
                      alAbrir(l);
                    }}
                  >
                    <strong>{textos.lineas[l.id]?.nombre}</strong> <span>{textos.lineas[l.id]?.cuando}</span> <span className={`estado ${estado}`}>{textos.estados[estado]}</span>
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
