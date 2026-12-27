import { useState } from 'react';
import type { AlmacenProgreso, Hoy } from '../aplicacion/almacen';
import type { Motor } from '../aplicacion/motor';
import { MUNDOS, cargarLibres } from '../contenido/mundos';
import { estadoMundo, mundoActual, pendientes } from '../dominio/camino';
import { abrirDuelo, cerrarDuelo, guardarJugada, prepararRevancha, superarRevancha } from '../dominio/duelo';
import type { Ejercicio } from '../dominio/ejercicio';
import { comoProblemas, type Desenlace, type Partida } from '../dominio/partida';
import { anotar, paraHoy, problemaDelDia, siguienteLibre, type Modo } from '../dominio/practica';
import type { Progreso } from '../dominio/progreso';
import { JEFES, perfilInfinito } from '../dominio/rival';
import { Cabecera } from './Cabecera';
import { Camino } from './Camino';
import { PantallaDuelo } from './PantallaDuelo';
import { PantallaEjercicio } from './PantallaEjercicio';
import { PantallaResultado } from './PantallaResultado';
import { TEXTOS, type Idioma } from './textos';

interface Tanda {
  modo: Modo | 'revancha';
  /** El día en que se abrió: si se cruza la medianoche, el premio es del día que empezó. */
  dia: string;
  ejercicios: readonly Ejercicio[];
  indice: number;
  libres: readonly Ejercicio[];
}

type Fin = Exclude<Desenlace, 'sigue'>;

type Vista = { tipo: 'camino' } | { tipo: 'duelo' } | { tipo: 'resultado'; partida: Partida; fin: Fin; premio: number } | { tipo: 'cargando' } | { tipo: 'aviso'; texto: string } | { tipo: 'tanda'; tanda: Tanda };

const CAMINO: Vista = { tipo: 'camino' };

function elegir(modo: Exclude<Modo, 'mundo'>, libres: readonly Ejercicio[], p: Progreso, dia: string): Ejercicio[] {
  if (modo === 'repaso') {
    const todos = new Map([...MUNDOS.flatMap((m) => m.ejercicios), ...libres].map((e) => [e.id, e]));
    return paraHoy(p, dia).flatMap((id) => todos.get(id) ?? []);
  }
  const e = modo === 'dia' ? problemaDelDia(libres, dia) : siguienteLibre(libres, p, Math.random());
  return e ? [e] : [];
}

interface Props {
  almacen: AlmacenProgreso;
  motor: Motor;
  hoy: Hoy;
  idioma: Idioma;
}

export function App({ almacen, motor, hoy, idioma }: Props) {
  const t = TEXTOS[idioma];
  const [progreso, setProgreso] = useState(() => almacen.leer());
  const [vista, setVista] = useState<Vista>(CAMINO);
  const volver = () => {
    setVista(CAMINO);
  };

  const guardar = (p: Progreso) => {
    setProgreso(p);
    almacen.guardar(p);
  };
  const tandaFija = (modo: Tanda['modo'], ejercicios: readonly Ejercicio[]) => {
    setVista({ tipo: 'tanda', tanda: { modo, dia: hoy(), ejercicios, indice: 0, libres: [] } });
  };
  /** El botón grande del camino: lo siguiente que toca. */
  const continuar = () => {
    const m = mundoActual(MUNDOS, progreso);
    const estado = m && estadoMundo(m, progreso);
    if (m && estado === 'entrenando') tandaFija('mundo', pendientes(m, progreso));
    else if (progreso.derrota && estado === 'derrota') setVista({ tipo: 'resultado', partida: progreso.derrota, fin: 'pierdes', premio: 0 });
    else if (estado === 'revancha') tandaFija('revancha', progreso.revancha);
    else {
      guardar(abrirDuelo(progreso, m?.numero ?? null));
      setVista({ tipo: 'duelo' });
    }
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
        alContinuar={continuar}
        alAbrir={(modo) => {
          void abrir(modo);
        }}
      />
    );
  }
  const nombreRival = (p: Partida) => (p.jefe === null ? t.duelo.rivalInfinito(p.ronda) : (t.jefes[p.jefe - 1] ?? ''));
  if (vista.tipo === 'duelo') {
    const { partida } = progreso;
    if (!partida) return null;
    const { jefe } = partida;
    return (
      <PantallaDuelo
        partida={partida}
        perfil={(jefe !== null && JEFES[jefe - 1]) || perfilInfinito(partida.ronda)}
        rival={nombreRival(partida)}
        saludo={(jefe !== null && t.duelo.saludos[jefe - 1]) || t.duelo.tuTurno}
        motor={motor}
        t={t}
        alJugar={(p) => {
          guardar(guardarJugada(progreso, p));
        }}
        alAcabar={(p, fin) => {
          const nuevo = cerrarDuelo(progreso, p, fin);
          guardar(nuevo);
          setVista({ tipo: 'resultado', partida: p, fin, premio: nuevo.monedas - progreso.monedas });
        }}
        alVolver={volver}
      />
    );
  }
  if (vista.tipo === 'resultado') {
    const { partida, fin, premio } = vista;
    const siguiente = mundoActual(MUNDOS, progreso);
    const detalle =
      partida.jefe === null
        ? fin === 'pierdes'
          ? t.duelo.fin(partida.ronda - 1)
          : fin === 'ganas'
            ? t.duelo.sube
            : t.duelo.otraVez
        : fin === 'ganas'
          ? siguiente
            ? t.duelo.abre(t.mundos[siguiente.numero - 1] ?? '')
            : t.duelo.abreInfinito
          : fin === 'tablas'
            ? t.duelo.otraVez
            : '';
    return (
      <PantallaResultado
        partida={partida}
        fin={fin}
        rival={nombreRival(partida)}
        detalle={detalle}
        premio={premio}
        motor={motor}
        t={t}
        alAnalizar={(errores) => {
          if (fin === 'pierdes' && partida.jefe !== null) guardar(prepararRevancha(progreso, comoProblemas(errores, progreso.nivel)));
        }}
        alVolver={volver}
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
    const nuevo = tanda.modo === 'revancha' ? superarRevancha(progreso, e) : anotar(progreso, e, tanda.modo, limpio, tanda.dia);
    guardar(nuevo);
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
      titulo={((tanda.modo === 'mundo' || tanda.modo === 'revancha') && t.titulos[actual.tema]) || t.busca}
      avance={avance}
      esUltimo={tanda.modo === 'dia' || (avance !== null && avance.indice + 1 === avance.total)}
      seRepasa={tanda.modo !== 'revancha'}
      rotulo={rotulo}
      t={t}
      alResolver={resolver}
      alSeguir={seguir}
      alVolver={volver}
    />
  );
}
