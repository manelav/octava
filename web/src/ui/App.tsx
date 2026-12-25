import { useState } from 'react';
import type { AlmacenProgreso } from '../aplicacion/almacen';
import { EJERCICIOS, MUNDOS } from '../contenido/mundos';
import { anotarResuelto, pendientes, type Mundo } from '../dominio/camino';
import type { Ejercicio } from '../dominio/ejercicio';
import { Camino } from './Camino';
import { PantallaEjercicio } from './PantallaEjercicio';
import { TEXTOS, type Idioma } from './textos';

export function App({ almacen, idioma }: { almacen: AlmacenProgreso; idioma: Idioma }) {
  const t = TEXTOS[idioma];
  const [progreso, setProgreso] = useState(() => almacen.leer());
  const [tanda, setTanda] = useState<{ ejercicios: Ejercicio[]; indice: number } | null>(null);

  const entrenar = (m: Mundo) => {
    const faltan = pendientes(m, progreso);
    const ids = faltan.length ? faltan : m.ejercicios;
    const ejercicios = EJERCICIOS.filter((e) => ids.includes(e.id));
    if (ejercicios.length) setTanda({ ejercicios, indice: 0 });
  };
  const resolver = (id: string) => {
    const nuevo = anotarResuelto(progreso, id);
    setProgreso(nuevo);
    almacen.guardar(nuevo);
  };

  const actual = tanda?.ejercicios[tanda.indice];
  if (!tanda || !actual) return <Camino mundos={MUNDOS} progreso={progreso} t={t} alEntrenar={entrenar} />;
  return (
    <PantallaEjercicio
      key={`${actual.id}-${String(tanda.indice)}`}
      ejercicio={actual}
      indice={tanda.indice}
      total={tanda.ejercicios.length}
      t={t}
      alResolver={resolver}
      alSeguir={() => {
        setTanda({ ...tanda, indice: tanda.indice + 1 });
      }}
      alVolver={() => {
        setTanda(null);
      }}
    />
  );
}
