import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { AlmacenProgreso } from '../aplicacion/almacen';
import * as contenido from '../contenido/mundos';
import { empezar, jugar, type Ejercicio } from '../dominio/ejercicio';
import { problemaDelDia } from '../dominio/practica';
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
function abrir(inicial: Partial<Progreso> = {}, idioma: 'es' | 'en' = 'es') {
  let guardado: Progreso = { ...PROGRESO_VACIO, ...inicial };
  const almacen: AlmacenProgreso = {
    leer: () => guardado,
    guardar: (p) => {
      guardado = p;
    },
  };
  render(<App almacen={almacen} hoy={() => HOY} idioma={idioma} />);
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
    expect(boton(/^Volver a hacerlos$/)).toBeEnabled();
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

it('elige idioma según el navegador', () => {
  expect([idiomaInicial('es-ES'), idiomaInicial('ca'), idiomaInicial('fr')]).toEqual(['es', 'es', 'en']);
});
