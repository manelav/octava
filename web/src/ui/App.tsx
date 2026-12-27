import { useCallback, useEffect, useRef, useState } from 'react';
import type { AlmacenProgreso, Hoy } from '../aplicacion/almacen';
import type { Motor } from '../aplicacion/motor';
import { COSMETICOS, buscarAspecto, type Aspecto } from '../contenido/cosmeticos';
import { MUNDOS, cargarLibres } from '../contenido/mundos';
import { aprender, estadoLinea, type Linea } from '../dominio/apertura';
import { cobrarCaballo } from '../dominio/caballo';
import { estadoMundo, mundoActual, pendientes } from '../dominio/camino';
import { abrirDuelo, cerrarDuelo, guardarJugada, prepararRevancha, superarRevancha } from '../dominio/duelo';
import type { Ejercicio } from '../dominio/ejercicio';
import { comoProblemas, type Desenlace, type Partida } from '../dominio/partida';
import { anotar, paraHoy, problemaDelDia, siguienteLibre, type Modo } from '../dominio/practica';
import type { Progreso } from '../dominio/progreso';
import { practicar } from '../dominio/racha';
import { poner, tirar } from '../dominio/recompensas';
import { JEFES, perfilInfinito } from '../dominio/rival';
import { Cabecera } from './Cabecera';
import { Camino } from './Camino';
import { PantallaAperturas } from './PantallaAperturas';
import { PantallaCaballo } from './PantallaCaballo';
import { PantallaColeccion } from './PantallaColeccion';
import { PantallaDuelo } from './PantallaDuelo';
import { PantallaEjercicio } from './PantallaEjercicio';
import { PantallaLinea } from './PantallaLinea';
import { PantallaResultado } from './PantallaResultado';
import { DibujoPuesto } from './Pieza';
import { puesto, variablesDe } from './aspecto';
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

type Vista = { tipo: 'camino' } | { tipo: 'coleccion' } | { tipo: 'caballo' } | { tipo: 'aperturas' } | { tipo: 'linea'; linea: Linea; sabida: boolean } | { tipo: 'duelo' } | { tipo: 'resultado'; partida: Partida; fin: Fin; premio: number } | { tipo: 'cargando' } | { tipo: 'aviso'; texto: string } | { tipo: 'tanda'; tanda: Tanda };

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

/** Viste la app con lo que lleva puesto la persona. */
export function App(props: Props) {
  const [progreso, setProgreso] = useState(() => props.almacen.leer());
  const tablero = puesto(progreso, 'tablero');
  const fondo = puesto(progreso, 'fondo');
  const piezas = puesto(progreso, 'piezas');
  useEffect(() => {
    // En la raíz, para que el fondo llegue a toda la ventana.
    for (const a of [tablero, fondo, piezas]) for (const [v, color] of Object.entries(variablesDe(a))) document.documentElement.style.setProperty(v, String(color));
  }, [tablero, fondo, piezas]);
  return (
    <DibujoPuesto value={piezas.dibujo ?? 'clasico'}>
      <Pantallas {...props} progreso={progreso} setProgreso={setProgreso} />
    </DibujoPuesto>
  );
}

function Pantallas({ almacen, motor, hoy, idioma, progreso, setProgreso }: Props & { progreso: Progreso; setProgreso: (p: Progreso) => void }) {
  const t = TEXTOS[idioma];
  const [vista, setVista] = useState<Vista>(CAMINO);
  const volver = () => {
    setVista(CAMINO);
  };

  // El minijuego acaba solo, por tiempo: necesita siempre el progreso más reciente.
  const ultimo = useRef(progreso);
  useEffect(() => {
    ultimo.current = progreso;
  }, [progreso]);
  const cobrar = useCallback(
    (capturas: number, dia: string): number => {
      const antes = ultimo.current;
      const nuevo = cobrarCaballo(antes, capturas, dia);
      setProgreso(nuevo);
      almacen.guardar(nuevo);
      return nuevo.monedas - antes.monedas;
    },
    [almacen, setProgreso],
  );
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
        alAbrir={(que) => {
          if (que === 'coleccion' || que === 'caballo' || que === 'aperturas') setVista({ tipo: que });
          else void abrir(que);
        }}
      />
    );
  }
  if (vista.tipo === 'coleccion') {
    return (
      <PantallaColeccion
        progreso={progreso}
        t={t}
        alTirar={(): Aspecto | null => {
          const r = tirar(progreso, COSMETICOS, Math.random);
          if (!r) return null;
          guardar(r.progreso);
          return buscarAspecto(r.premio.id) ?? null;
        }}
        alPoner={(a) => {
          guardar(poner(progreso, a));
        }}
        alVolver={volver}
      />
    );
  }
  if (vista.tipo === 'caballo') return <PantallaCaballo yaCobrado={progreso.caballo.dia === hoy()} record={progreso.caballo.record} t={t} hoy={hoy} alAcabar={cobrar} alVolver={volver} />;
  if (vista.tipo === 'aperturas') {
    return (
      <PantallaAperturas
        progreso={progreso}
        hoy={hoy()}
        t={t}
        alAbrir={(linea) => {
          setVista({ tipo: 'linea', linea, sabida: estadoLinea(progreso, linea.id, hoy()) !== 'nueva' });
        }}
        alVolver={volver}
      />
    );
  }
  if (vista.tipo === 'linea') {
    const { linea, sabida } = vista;
    return (
      <PantallaLinea
        linea={linea}
        sabida={sabida}
        t={t}
        alFallar={() => {
          guardar(aprender(progreso, linea, false, hoy()));
        }}
        alAcabar={(limpia) => {
          const nuevo = practicar(aprender(progreso, linea, limpia, hoy()), hoy());
          guardar(nuevo);
          return nuevo.monedas - progreso.monedas;
        }}
        alVolver={() => {
          setVista({ tipo: 'aperturas' });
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
          const nuevo = practicar(cerrarDuelo(progreso, p, fin), hoy());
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
    const botin = t.cosmeticos[COSMETICOS.find((c) => c.jefe === partida.jefe)?.id ?? ''];
    const detalle =
      partida.jefe === null
        ? fin === 'pierdes'
          ? t.duelo.fin(partida.ronda - 1)
          : fin === 'ganas'
            ? t.duelo.sube
            : t.duelo.otraVez
        : fin === 'ganas'
          ? `${siguiente ? t.duelo.abre(t.mundos[siguiente.numero - 1] ?? '') : t.duelo.abreInfinito} ${botin ? t.duelo.botin(botin) : ''}`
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
    const nuevo = practicar(tanda.modo === 'revancha' ? superarRevancha(progreso, e) : anotar(progreso, e, tanda.modo, limpio, tanda.dia), hoy());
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
