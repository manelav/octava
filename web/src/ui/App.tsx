import { useState } from 'react';
import type { AlmacenProgreso, Hoy } from '../aplicacion/almacen';
import { MUNDOS, cargarLibres } from '../contenido/mundos';
import { pendientes, type Mundo } from '../dominio/camino';
import type { Ejercicio } from '../dominio/ejercicio';
import { anotar, paraHoy, problemaDelDia, siguienteLibre, type Modo } from '../dominio/practica';
import type { Progreso } from '../dominio/progreso';
import { Cabecera } from './Cabecera';
import { Camino } from './Camino';
import { PantallaEjercicio } from './PantallaEjercicio';
import { TEXTOS, type Idioma } from './textos';

interface Tanda {
  modo: Modo;
  /** El día en que se abrió: si se cruza la medianoche, el premio es del día que empezó. */
  dia: string;
  ejercicios: readonly Ejercicio[];
  indice: number;
  libres: readonly Ejercicio[];
}

type Vista = { tipo: 'camino' } | { tipo: 'cargando' } | { tipo: 'aviso'; texto: string } | { tipo: 'tanda'; tanda: Tanda };

const CAMINO: Vista = { tipo: 'camino' };

function elegir(modo: Exclude<Modo, 'mundo'>, libres: readonly Ejercicio[], p: Progreso, dia: string): Ejercicio[] {
  if (modo === 'repaso') {
    const todos = new Map([...MUNDOS.flatMap((m) => m.ejercicios), ...libres].map((e) => [e.id, e]));
    return paraHoy(p, dia).flatMap((id) => todos.get(id) ?? []);
  }
  const e = modo === 'dia' ? problemaDelDia(libres, dia) : siguienteLibre(libres, p, Math.random());
  return e ? [e] : [];
}

export function App({ almacen, hoy, idioma }: { almacen: AlmacenProgreso; hoy: Hoy; idioma: Idioma }) {
  const t = TEXTOS[idioma];
  const [progreso, setProgreso] = useState(() => almacen.leer());
  const [vista, setVista] = useState<Vista>(CAMINO);
  const volver = () => {
    setVista(CAMINO);
  };

  const entrenar = (m: Mundo) => {
    const faltan = pendientes(m, progreso);
    setVista({ tipo: 'tanda', tanda: { modo: 'mundo', dia: hoy(), ejercicios: faltan.length ? faltan : m.ejercicios, indice: 0, libres: [] } });
  };
  const abrir = async (modo: Exclude<Modo, 'mundo'>) => {
    setVista({ tipo: 'cargando' });
    try {
      const libres = await cargarLibres();
      const dia = hoy();
      const ejercicios = elegir(modo, libres, progreso, dia);
      const nueva: Vista = ejercicios.length ? { tipo: 'tanda', tanda: { modo, dia, ejercicios, indice: 0, libres } } : { tipo: 'aviso', texto: t.sinProblemas };
      // Si se ha vuelto al camino mientras cargaba, no se le cambia la pantalla.
      setVista((v) => (v.tipo === 'cargando' ? nueva : v));
    } catch {
      setVista((v) => (v.tipo === 'cargando' ? { tipo: 'aviso', texto: t.sinCarga } : v));
    }
  };

  if (vista.tipo === 'camino') {
    return (
      <Camino
        mundos={MUNDOS}
        progreso={progreso}
        hoy={hoy()}
        t={t}
        alEntrenar={entrenar}
        alAbrir={(modo) => {
          void abrir(modo);
        }}
      />
    );
  }
  if (vista.tipo !== 'tanda') {
    return (
      <main className="ejercicio">
        <Cabecera t={t} alVolver={volver} />
        <p role="status" className="aviso">
          {vista.tipo === 'cargando' ? t.cargando : vista.texto}
        </p>
      </main>
    );
  }

  const { tanda } = vista;
  const actual = tanda.ejercicios[tanda.indice];
  if (!actual) return null;
  const resolver = (e: Ejercicio, limpio: boolean): number => {
    const nuevo = anotar(progreso, e, tanda.modo, limpio, tanda.dia);
    setProgreso(nuevo);
    almacen.guardar(nuevo);
    return nuevo.monedas - progreso.monedas;
  };
  const seguir = () => {
    if (tanda.modo === 'libre') {
      const ejercicios = elegir('libre', tanda.libres, progreso, tanda.dia);
      setVista(ejercicios.length ? { tipo: 'tanda', tanda: { ...tanda, ejercicios } } : { tipo: 'aviso', texto: t.sinProblemas });
    } else if (tanda.indice + 1 < tanda.ejercicios.length) setVista({ tipo: 'tanda', tanda: { ...tanda, indice: tanda.indice + 1 } });
    else volver();
  };
  const avance = tanda.modo === 'libre' || tanda.modo === 'dia' ? null : { indice: tanda.indice, total: tanda.ejercicios.length };
  const rotulo = avance ? t.de(avance.indice + 1, avance.total) : tanda.modo === 'dia' ? t.dia : t.nivel(progreso.nivel);
  return (
    <PantallaEjercicio
      key={`${actual.id}-${String(tanda.indice)}`}
      ejercicio={actual}
      titulo={(tanda.modo === 'mundo' && t.titulos[actual.tema]) || t.busca}
      avance={avance}
      esUltimo={tanda.modo === 'dia' || (avance !== null && avance.indice + 1 === avance.total)}
      rotulo={rotulo}
      t={t}
      alResolver={resolver}
      alSeguir={seguir}
      alVolver={volver}
    />
  );
}
