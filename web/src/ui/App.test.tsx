import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { AlmacenProgreso } from '../aplicacion/almacen';
import type { Motor } from '../aplicacion/motor';
import { COSMETICOS } from '../contenido/cosmeticos';
import { LINEAS } from '../contenido/aperturas';
import * as contenido from '../contenido/mundos';
import { empezar, jugar, type Ejercicio } from '../dominio/ejercicio';
import { problemaDelDia } from '../dominio/practica';
import type { Candidata } from '../dominio/rival';
import { PROGRESO_VACIO, type Progreso } from '../dominio/progreso';
import { App } from './App';
import { idiomaInicial } from './textos';

const HOY = '2026-12-31';
const primero = contenido.MUNDOS[0]?.ejercicios[0];
if (!primero) throw new Error('Falta el primer problema');

/** El botón de una casilla: su nombre empieza por ella. */
const enCasilla = (c: string) => screen.getByRole('button', { name: (n) => n.startsWith(`${c}, `) });
const boton = (n: RegExp) => screen.getByRole('button', { name: n });
const tocar = async (n: RegExp) => {
  await userEvent.click(boton(n));
};
const casilla = async (c: string) => {
  await userEvent.click(enCasilla(c));
};
const resolver = async (e: Ejercicio) => {
  let p = empezar(e);
  while (!p.resuelto) {
    const j = e.solucion[p.paso] ?? '';
    await casilla(j.slice(0, 2));
    await casilla(j.slice(2, 4));
    const r = jugar(e, p, j.slice(0, 2), j.slice(2, 4));
    if (r.tipo !== 'acierto') throw new Error('La solución no vale');
    p = r.posicion;
  }
};
const TODOS = contenido.MUNDOS.map((m) => m.ejercicios.map((e) => e.id));
/** Contesta con las jugadas del guion; al analizar, dice lo que se le pida. */
const motorFalso = (guion: string[], analisis: (fen: string, variantes: number) => Candidata[] = () => []): Motor => ({
  analizar: (fen, _, variantes) => Promise.resolve(variantes === 100 ? [{ jugada: guion.shift() ?? '', puntos: 0 }] : analisis(fen, variantes)),
});

function abrir(inicial: Partial<Progreso> = {}, idioma: 'es' | 'en' = 'es', motor: Motor = motorFalso([]), hoy = () => HOY) {
  let guardado: Progreso = { ...PROGRESO_VACIO, ...inicial };
  const almacen: AlmacenProgreso = {
    leer: () => guardado,
    guardar: (p) => {
      guardado = p;
    },
  };
  render(<App almacen={almacen} motor={motor} hoy={hoy} idioma={idioma} />);
  return () => guardado;
}

describe('mundos', () => {
  it('resolver uno da monedas, se guarda y descuenta de los que faltan', async () => {
    const guardado = abrir();
    expect(screen.getByText('Te faltan 10 problemas para retar a Pau.')).toBeInTheDocument();
    await tocar(/^Entrenar$/);
    await resolver(primero);
    expect(screen.getByRole('status')).toHaveTextContent('+10 monedas');
    expect(guardado()).toMatchObject({ resueltos: [primero.id], monedas: 10 });
    await tocar(/^Siguiente$/);
    expect(screen.getByText('2 de 10')).toBeInTheDocument();
    await tocar(/Volver al camino/);
    expect(screen.getByText('Te faltan 9 problemas para retar a Pau.')).toBeInTheDocument();
    expect(screen.getByText('10 monedas')).toBeInTheDocument();
  });

  it('con el último, el jefe queda listo', async () => {
    const ids = contenido.MUNDOS[0]?.ejercicios.map((e) => e.id) ?? [];
    abrir({ resueltos: ids.slice(1) });
    await tocar(/^Entrenar$/);
    await resolver(primero);
    await tocar(/^Ver el camino$/);
    expect(screen.getByText(/Ya puedes retar a Pau/)).toBeInTheDocument();
    expect(boton(/^Retar a Pau$/)).toBeEnabled();
  });

  it('pedir pista marca la pieza y la casilla, baja el premio y lo manda a repaso', async () => {
    const guardado = abrir();
    await tocar(/^Entrenar$/);
    await tocar(/^Pista$/);
    expect(enCasilla(primero.solucion[0]?.slice(0, 2) ?? '')).toHaveClass('marcada');
    await tocar(/^Otra pista$/);
    expect(enCasilla(primero.solucion[0]?.slice(2, 4) ?? '')).toHaveClass('marcada');
    expect(boton(/^Otra pista$/)).toBeDisabled();
    await resolver(primero);
    expect(screen.getByRole('status')).toHaveTextContent('+3 monedas Volverá mañana');
    expect(guardado().repasos).toHaveLength(1);
  });
});

describe('tablero', () => {
  it('con negras, se ve desde su lado', async () => {
    abrir();
    await tocar(/^Entrenar$/);
    expect(primero.fen).toContain(' b ');
    expect(screen.getByText('Juegan negras.')).toBeInTheDocument();
    expect(within(screen.getByRole('group')).getAllByRole('button')[0]).toHaveAccessibleName(/^h1/);
  });
  it('tocar una pieza rival no la elige, tocar dos veces la suelta y una jugada mala avisa', async () => {
    abrir();
    await tocar(/^Entrenar$/);
    await casilla('d1');
    expect(boton(/^d1/)).toHaveAttribute('aria-pressed', 'false');
    await casilla('g8');
    expect(boton(/^g8/)).toHaveAttribute('aria-pressed', 'true');
    await casilla('g8');
    expect(boton(/^g8/)).toHaveAttribute('aria-pressed', 'false');
    await casilla('g8');
    await casilla('h7');
    expect(screen.getByRole('status')).toHaveTextContent('Hay algo mejor');
  });
});

describe('problema del día', () => {
  it('se resuelve una vez al día y da 30 monedas a la primera', async () => {
    const e = problemaDelDia(await contenido.cargarLibres(), HOY);
    if (!e) throw new Error('No hay problema del día');
    const guardado = abrir();
    await tocar(/^Problema del día/);
    await screen.findByRole('group');
    await resolver(e);
    expect(guardado()).toMatchObject({ monedas: 30, dia: HOY });
    await tocar(/^Ver el camino$/);
    expect(boton(/^Problema del día/)).toBeDisabled();
  });
});

describe('práctica libre y repaso', () => {
  it('la libre sigue con otro problema distinto', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const libres = await contenido.cargarLibres();
    const guardado = abrir({ nivel: 700 });
    await tocar(/^Práctica libre/);
    await screen.findByRole('group');
    const antes = libres.find((e) => e.nivel === 700);
    if (!antes) throw new Error('No hay de nivel 700');
    await resolver(antes);
    expect(guardado().resueltos).toEqual([antes.id]);
    await tocar(/^Siguiente$/);
    expect(screen.getByRole('status')).toHaveTextContent('Toca una pieza');
  });
  it('avisa al acabarlos todos', async () => {
    abrir({ resueltos: (await contenido.cargarLibres()).map((e) => e.id) });
    await tocar(/^Práctica libre/);
    expect(await screen.findByText(/Has resuelto todos/)).toBeInTheDocument();
  });
  it('el repaso trae solo los de hoy', async () => {
    abrir({ resueltos: [primero.id], repasos: [{ id: primero.id, vuelta: 0, toca: HOY }, { id: 'otro', vuelta: 0, toca: '2027-02-01' }] });
    expect(boton(/^Repasar fallos/)).toHaveTextContent('1 te espera hoy');
    await tocar(/^Repasar fallos/);
    await screen.findByRole('group');
    await resolver(primero);
    await tocar(/^Ver el camino$/);
    expect(boton(/^Repasar fallos/)).toBeDisabled();
  });
  it('si no se pueden cargar, lo dice y deja volver', async () => {
    vi.spyOn(contenido, 'cargarLibres').mockRejectedValue(new Error('sin red'));
    abrir({}, 'en');
    await tocar(/^Free practice/);
    expect(await screen.findByText(/could not be loaded/)).toBeInTheDocument();
    await tocar(/Back to the path/);
    expect(boton(/^Train$/)).toBeInTheDocument();
  });
});

describe('duelo', () => {
  const listo = { resueltos: TODOS[0] ?? [] };
  const jugada = async (j: string) => {
    await waitFor(() => {
      expect(enCasilla(j.slice(0, 2))).toHaveAttribute('aria-disabled', 'false');
    }, { timeout: 2000 });
    await casilla(j.slice(0, 2));
    await casilla(j.slice(2, 4));
  };

  it('ganar al jefe abre el mundo siguiente', async () => {
    const guardado = abrir(listo, 'es', motorFalso(['f7f6', 'g7g5']));
    await tocar(/^Retar a Pau$/);
    expect(screen.getByRole('status')).toHaveTextContent('Pau empuja peones');
    for (const j of ['e2e4', 'd2d4', 'd1h5']) await jugada(j);
    expect(await screen.findByText('Has vencido a Pau')).toBeInTheDocument();
    expect(screen.getByText('+200 monedas')).toBeInTheDocument();
    expect(screen.getByText(/El huerto de Pau/)).toBeInTheDocument();
    expect(await screen.findByText('No hay errores graves en tus jugadas.')).toBeInTheDocument();
    expect(guardado()).toMatchObject({ jefesVencidos: [1], monedas: 200, partida: null });
    await tocar(/^Ver el camino$/);
    expect(screen.getByRole('heading', { name: 'Mates en una' })).toBeInTheDocument();
  });

  it('perder explica el error y pide resolverlo antes de la revancha', async () => {
    const analisis = (fen: string, variantes: number): Candidata[] => (variantes === 1 ? [fen.includes(' w ') ? { jugada: 'e2e4', puntos: 30 } : { jugada: 'd8h4', puntos: fen.includes('6P1') ? 9999 : 0 }] : [{ jugada: 'e2e4', puntos: 30 }]);
    const guardado = abrir(listo, 'es', motorFalso(['e7e5', 'd8h4'], analisis));
    await tocar(/^Retar a Pau$/);
    await jugada('f2f3');
    await jugada('g2g4');
    expect(await screen.findByText('Pau te ha ganado')).toBeInTheDocument();
    expect(await screen.findByText('Jugada 2: jugaste peón a g4. Era mejor peón a e4.')).toBeInTheDocument();
    expect(screen.getByText('Dejó que te dieran mate.')).toBeInTheDocument();
    await tocar(/^Ver el camino$/);
    await tocar(/^Preparar la revancha$/);
    expect(screen.getByRole('heading', { name: /Aquí fallaste/ })).toBeInTheDocument();
    await casilla('e2');
    await casilla('e4');
    expect(screen.getByRole('status')).toHaveTextContent('Recuérdala para la revancha');
    await tocar(/^Ver el camino$/);
    expect(boton(/^Retar a Pau$/)).toBeEnabled();
    expect(guardado()).toMatchObject({ revancha: [], monedas: 0 });
  });

  it('las ayudas se gastan', async () => {
    const guardado = abrir(listo, 'es', motorFalso(['e7e5'], () => [{ jugada: 'd2d4', puntos: 20 }]));
    await tocar(/^Retar a Pau$/);
    expect(boton(/^Deshacer/)).toBeDisabled();
    await tocar(/^Pista \(2\)$/);
    expect(await screen.findByText('Pista: peón a d4.')).toBeInTheDocument();
    expect(boton(/^Pista \(1\)$/)).toBeDisabled();
    expect(boton(/^d4, /)).toHaveClass('marcada');
    await jugada('e2e4');
    await waitFor(() => {
      expect(boton(/^Deshacer \(1\)$/)).toBeEnabled();
    }, { timeout: 2000 });
    await tocar(/^Deshacer/);
    expect(guardado().partida).toMatchObject({ jugadas: [], pistas: 1, deshacer: 0 });
    expect(boton(/^Deshacer \(0\)$/)).toBeDisabled();
  });

  it('se puede dejar a medias, y rendirse pide confirmación', async () => {
    const partida = { jefe: 1, ronda: 0, color: 'w' as const, jugadas: ['e2e4', 'e7e5'], pistas: 2, deshacer: 1 };
    const guardado = abrir({ ...listo, partida });
    await tocar(/^Seguir la partida$/);
    expect(boton(/^e5, peón negro/)).toBeInTheDocument();
    await tocar(/^Rendirse$/);
    await tocar(/^Seguir jugando$/);
    await tocar(/^Rendirse$/);
    await tocar(/^Rendirse$/);
    expect(await screen.findByText('Pau te ha ganado')).toBeInTheDocument();
    expect(guardado()).toMatchObject({ partida: null, jugadas: 1, jefesVencidos: [], racha: { dias: 1, ultimo: HOY } });
  });

  it('no se puede saltar la revancha saliendo antes de que acabe el análisis', async () => {
    let soltar: () => void = () => undefined;
    const espera = new Promise<void>((ok) => {
      soltar = ok;
    });
    const partida = { jefe: 1, ronda: 0, color: 'w' as const, jugadas: ['f2f3', 'e7e5', 'g2g4', 'a7a6'], pistas: 2, deshacer: 1 };
    const motor: Motor = {
      analizar: async (fen) => {
        await espera;
        return [{ jugada: fen.includes(' w ') ? 'e2e4' : 'd8h4', puntos: fen.includes(' w ') ? 30 : 400 }];
      },
    };
    const guardado = abrir({ ...listo, partida }, 'es', motor);
    await tocar(/^Seguir la partida$/);
    await tocar(/^Rendirse$/);
    await tocar(/^Rendirse$/);
    await tocar(/Volver al camino/);
    expect(screen.queryByRole('button', { name: 'Retar a Pau' })).not.toBeInTheDocument();
    expect(guardado().derrota).not.toBeNull();
    soltar();
    await tocar(/^Ver mis errores$/);
    await screen.findByText('Tus momentos clave');
    await tocar(/^Ver el camino$/);
    expect(boton(/^Preparar la revancha$/)).toBeEnabled();
    expect(guardado().derrota).toBeNull();
  });

  it('una pista que llega tarde no pisa lo jugado mientras tanto', async () => {
    let soltar: (c: Candidata[]) => void = () => undefined;
    const motor: Motor = {
      analizar: (_, __, variantes) =>
        variantes === 1
          ? new Promise((ok) => {
              soltar = ok;
            })
          : Promise.resolve([]),
    };
    const guardado = abrir(listo, 'es', motor);
    await tocar(/^Retar a Pau$/);
    await tocar(/^Pista \(2\)$/);
    await tocar(/Volver al camino/);
    await tocar(/^Seguir la partida$/);
    await jugada('g1f3');
    soltar([{ jugada: 'e2e4', puntos: 20 }]);
    await Promise.resolve();
    expect(guardado().partida).toMatchObject({ jugadas: ['g1f3'], pistas: 1 });
  });

  it('dice qué ha jugado el rival y, si la pista falla, no la cobra', async () => {
    const analizar = vi.fn<Motor['analizar']>().mockResolvedValueOnce([{ jugada: 'e7e5', puntos: 0 }]).mockRejectedValue(new Error('no'));
    const guardado = abrir(listo, 'es', { analizar });
    await tocar(/^Retar a Pau$/);
    await jugada('e2e4');
    expect(await screen.findByText('Pau ha jugado peón a e5. Te toca.')).toBeInTheDocument();
    await tocar(/^Pista \(2\)$/);
    expect(await screen.findByText(/no ha podido arrancar/)).toBeInTheDocument();
    expect(guardado().partida?.pistas).toBe(2);
  });

  it('si no se puede analizar, se puede volver a intentar', async () => {
    const partida = { jefe: 1, ronda: 0, color: 'w' as const, jugadas: ['e2e4', 'e7e5'], pistas: 2, deshacer: 1 };
    const analizar = vi.fn<Motor['analizar']>().mockRejectedValueOnce(new Error('no')).mockResolvedValue([{ jugada: 'e2e4', puntos: 0 }]);
    abrir({ ...listo, partida }, 'es', { analizar });
    await tocar(/^Seguir la partida$/);
    await tocar(/^Rendirse$/);
    await tocar(/^Rendirse$/);
    await screen.findByText('No se ha podido analizar la partida.');
    await tocar(/^Volver a intentarlo$/);
    expect(await screen.findByText(/No hay errores graves/)).toBeInTheDocument();
  });

  it('al coronar pregunta la pieza', async () => {
    const partida = { jefe: 1, ronda: 0, color: 'w' as const, jugadas: ['a2a4', 'b7b5', 'a4b5', 'a7a6', 'b5a6', 'c8b7', 'a6b7', 'd7d6'], pistas: 2, deshacer: 1 };
    abrir({ ...listo, partida }, 'es', motorFalso(['e7e5']));
    await tocar(/^Seguir la partida$/);
    await jugada('b7a8');
    expect(screen.getByRole('status')).toHaveTextContent('Tu peón corona');
    await tocar(/^caballo blanco$/);
    expect(boton(/^a8, caballo blanco/)).toBeInTheDocument();
  });

  it('si el motor falla, la partida se conserva y se puede reintentar', async () => {
    const analizar = vi.fn<Motor['analizar']>().mockRejectedValueOnce(new Error('no')).mockResolvedValue([{ jugada: 'e7e5', puntos: 0 }]);
    const guardado = abrir(listo, 'es', { analizar });
    await tocar(/^Retar a Pau$/);
    await jugada('e2e4');
    await userEvent.click(await screen.findByRole('button', { name: 'Volver a intentarlo' }));
    await waitFor(() => {
      expect(guardado().partida?.jugadas).toEqual(['e2e4', 'e7e5']);
    }, { timeout: 2000 });
  });

  it('tras los ocho jefes llega el modo infinito', async () => {
    const guardado = abrir({ resueltos: TODOS.flat(), jefesVencidos: [1, 2, 3, 4, 5, 6, 7, 8], seguidas: 2, record: 4 }, 'es', motorFalso(['f7f6', 'g7g5']));
    expect(screen.getByText(/Llevas 2. Tu récord: 4/)).toBeInTheDocument();
    await tocar(/^Jugar contra el rival 3$/);
    for (const j of ['e2e4', 'd2d4', 'd1h5']) await jugada(j);
    expect(await screen.findByText('Has vencido a Rival 3')).toBeInTheDocument();
    expect(guardado().seguidas).toBe(3);
  });
});

describe('colección', () => {
  const variable = (v: string) => document.documentElement.style.getPropertyValue(v);

  it('tirar cuesta 100, enseña el premio y se puede poner', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const guardado = abrir({ monedas: 150 });
    await tocar(/^150 monedas/);
    expect(screen.getByText('70 %')).toBeInTheDocument();
    await tocar(/^Tirar por 100 monedas$/);
    expect(screen.getByRole('heading', { name: 'Prado' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Te ha tocado' })).toHaveFocus();
    await tocar(/^Ponérmelo$/);
    expect(guardado()).toMatchObject({ monedas: 50, cosmeticos: ['tablero-prado'], puestos: { tablero: 'tablero-prado' } });
    expect(variable('--casilla-oscura')).toBe('#6f9a5a');
    expect(screen.getByRole('region', { name: 'Tirar por 100 monedas' })).toHaveFocus();
    expect(boton(/^Tirar/)).toBeDisabled();
    expect(screen.getByText('Te faltan 50 monedas para la próxima tirada.')).toBeInTheDocument();
  });

  it('lo que no se tiene está cerrado y dice cómo conseguirlo', async () => {
    const guardado = abrir({ jefesVencidos: [1] });
    await tocar(/^0 monedas/);
    expect(boton(/^La verbena de Lola Vence a Lola$/)).toBeDisabled();
    await tocar(/^El huerto de Pau/);
    expect(guardado().puestos.tablero).toBe('botin-pau');
    expect(boton(/^El huerto de Pau/)).toHaveAttribute('aria-pressed', 'true');
  });

  it('un aspecto guardado que no es suyo no se pone', () => {
    abrir({ puestos: { tablero: 'tablero-dorado', fondo: 'no-existe', piezas: 'tablero-prado' } });
    expect([variable('--casilla-oscura'), variable('--cielo'), variable('--negra')]).toEqual(['#7c8fc4', '#dce4f7', '#17213f']);
  });

  it('con los legendarios ganados no promete otro', async () => {
    abrir({ cosmeticos: COSMETICOS.filter((c) => c.rareza === 'legendario').map((c) => c.id) });
    await tocar(/^0 monedas/);
    expect(screen.getByText('0 %')).toBeInTheDocument();
    expect(screen.getByText(/Raro o mejor asegurado en 10/)).toBeInTheDocument();
    expect(screen.queryByText(/Legendario asegurado/)).not.toBeInTheDocument();
  });

  it('con todo ganado ya no se tira', async () => {
    abrir({ monedas: 500, cosmeticos: COSMETICOS.map((c) => c.id) }, 'en');
    await tocar(/^500 coins/);
    expect(screen.getByText('You already have every prize from the draws.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Draw/ })).not.toBeInTheDocument();
  });
});

describe('racha', () => {
  it('sube al resolver un problema', async () => {
    abrir({ racha: { dias: 4, ultimo: '2026-12-30', descansos: 1 } });
    expect(screen.getByText(/Racha: 4 días/)).toBeInTheDocument();
    await tocar(/^Entrenar$/);
    await resolver(primero);
    await tocar(/Volver al camino/);
    expect(screen.getByText(/Racha: 5 días/)).toBeInTheDocument();
  });
});

describe('minijuego', () => {
  const capturarUna = () => {
    for (let i = 0; i < 300 && !/[1-9]/.test(screen.getByRole('status').textContent); i++) {
      const cerca = screen.getAllByRole('button').filter((b) => b.classList.contains('posible'));
      fireEvent.click(cerca.find((b) => (b.getAttribute('aria-label') ?? '').includes('peón')) ?? cerca[(i * 7) % cerca.length] ?? document.body);
    }
  };
  it('salir a mitad guarda lo capturado', async () => {
    const guardado = abrir();
    await tocar(/^Minijuego/);
    await tocar(/^Empezar$/);
    expect(boton(/^d4, caballo blanco/)).toHaveFocus();
    capturarUna();
    await tocar(/Volver al camino/);
    expect(guardado()).toMatchObject({ monedas: 2, caballo: { dia: HOY, record: 1 } });
  });
  it('cuenta el día en que empezó la ronda, aunque acabe pasada la medianoche', async () => {
    let dia = HOY;
    const guardado = abrir({ caballo: { dia: HOY, record: 0 } }, 'es', undefined, () => dia);
    await tocar(/^Minijuego/);
    await tocar(/^Empezar$/);
    capturarUna();
    dia = '2027-01-01';
    await tocar(/Volver al camino/);
    expect(guardado()).toMatchObject({ monedas: 0, caballo: { dia: HOY, record: 1 } });
  });

  it('acaba a los 60 segundos, paga una vez al día y guarda el récord', async () => {
    const guardado = abrir();
    await tocar(/^Minijuego/);
    vi.useFakeTimers();
    try {
      fireEvent.click(boton(/^Empezar$/));
      const saltarOtraVez = (i: number) => {
        const cerca = screen.getAllByRole('button').filter((b) => b.classList.contains('posible'));
        fireEvent.click(cerca.find((b) => (b.getAttribute('aria-label') ?? '').includes('peón')) ?? cerca[(i * 7) % cerca.length] ?? document.body);
      };
      for (let i = 0; i < 300; i++) saltarOtraVez(i);
      const n = Number(/\d+/.exec(screen.getByRole('status').textContent)?.[0]);
      act(() => {
        vi.advanceTimersByTime(59_000);
      });
      expect(screen.getByRole('timer')).toHaveTextContent('1 s');
      act(() => {
        vi.advanceTimersByTime(1_500);
      });
      expect(n).toBeGreaterThan(0);
      expect(guardado()).toMatchObject({ monedas: Math.min(40, n * 2), caballo: { dia: HOY, record: n } });
      expect(screen.getByRole('status')).toHaveTextContent('¡Nuevo récord!');
      fireEvent.click(boton(/^Otra ronda$/));
      act(() => {
        vi.advanceTimersByTime(61_000);
      });
      expect(guardado().monedas).toBe(Math.min(40, n * 2));
    } finally {
      vi.useRealTimers();
    }
  });
});

it('elige idioma según el navegador', () => {
  expect([idiomaInicial('es-ES'), idiomaInicial('ca'), idiomaInicial('fr')]).toEqual(['es', 'es', 'en']);
});

describe('aperturas', () => {
  const jugarLa = async (id: string) => {
    const l = LINEAS.find((x) => x.id === id);
    for (const [i, j] of (l?.jugadas ?? []).entries()) {
      if ((i % 2 === 0) !== (l?.color === 'w')) continue;
      await casilla(j.slice(0, 2));
      await casilla(j.slice(2, 4));
    }
  };

  it('se aprende con ayuda, luego sin ella, y entonces cuenta', async () => {
    const guardado = abrir();
    await tocar(/^Aperturas Sabes 0 de 9/);
    await tocar(/^La tranquila/);
    expect(screen.getByText('Tú, peón a e4.')).toBeInTheDocument();
    expect(screen.getByText(/Ocupas el centro/)).toBeInTheDocument();
    await jugarLa('italiana-tranquila');
    expect(guardado().monedas).toBe(0);
    expect(boton(/^Hacerla sin ayuda/)).toHaveFocus();
    await tocar(/^Hacerla sin ayuda/);
    expect(screen.queryByText('Tú, peón a e4.')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'La tranquila' })).toHaveFocus();
    await jugarLa('italiana-tranquila');
    expect(screen.getByText('+20 monedas')).toBeInTheDocument();
    expect(guardado()).toMatchObject({ monedas: 20, aperturas: [{ id: 'italiana-tranquila', vuelta: 0, toca: '2027-01-01' }], racha: { dias: 1, ultimo: HOY } });
    await tocar(/^Ver las líneas/);
    expect(boton(/^La tranquila.*Sabida/)).toBeInTheDocument();
  });

  it('con negras el tablero se gira y el rival ya ha movido', async () => {
    abrir();
    await tocar(/^Aperturas/);
    await tocar(/^Parar el mate del pastor/);
    expect(screen.getByText(/El rival juega peón a e4/)).toBeInTheDocument();
    expect(boton(/^h1, /).compareDocumentPosition(boton(/^a8, /))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('un fallo no se cobra; al segundo, enseña la jugada', async () => {
    const guardado = abrir({ aperturas: [{ id: 'italiana-tranquila', vuelta: 2, toca: HOY }] });
    await tocar(/^Aperturas 1 para repasar hoy/);
    await tocar(/^La tranquila.*Toca repasar/);
    for (const mostrada of [false, true]) {
      await casilla('d2');
      await casilla('d4');
      expect(screen.getByRole('status')).toHaveTextContent('esta línea sigue por otro lado');
      expect(screen.queryByText(/Toca peón a e4/) !== null).toBe(mostrada);
    }
    await jugarLa('italiana-tranquila');
    expect(screen.getByText(/con 2 fallos/)).toBeInTheDocument();
    expect(guardado()).toMatchObject({ monedas: 0, aperturas: [{ vuelta: 0, toca: '2027-01-01' }] });
    await tocar(/^Verla otra vez/);
    expect(screen.getByText('Tú, peón a e4.')).toBeInTheDocument();
  });

  it('el fallo de un repaso cuenta aunque se salga a medias', async () => {
    const guardado = abrir({ aperturas: [{ id: 'italiana-tranquila', vuelta: 2, toca: HOY }] });
    await tocar(/^Aperturas/);
    await tocar(/^La tranquila/);
    await casilla('d2');
    await casilla('d4');
    await tocar(/^Volver/);
    expect(guardado().aperturas).toEqual([{ id: 'italiana-tranquila', vuelta: 0, toca: '2027-01-01' }]);
  });

  it('una línea nueva con fallos no paga hasta que sale limpia', async () => {
    const guardado = abrir();
    await tocar(/^Aperturas/);
    await tocar(/^La tranquila/);
    expect(enCasilla('e4')).toHaveClass('marcada');
    await jugarLa('italiana-tranquila');
    await tocar(/^Hacerla sin ayuda/);
    expect(enCasilla('e4')).not.toHaveClass('marcada');
    await casilla('d2');
    await casilla('d4');
    await jugarLa('italiana-tranquila');
    expect(guardado()).toMatchObject({ monedas: 0, aperturas: [] });
    await tocar(/^Repetirla/);
    await jugarLa('italiana-tranquila');
    expect(guardado()).toMatchObject({ monedas: 20, aperturas: [{ vuelta: 0 }] });
  });
});
