import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { almacenLocal } from '../infraestructura/almacen-local';
import { App } from './App';
import { idiomaInicial } from './textos';

const tocar = async (nombre: RegExp) => {
  await userEvent.click(screen.getByRole('button', { name: nombre }));
};

describe('App', () => {
  it('se entrena de principio a fin y el jefe queda listo', async () => {
    const { unmount } = render(<App almacen={almacenLocal} idioma="es" />);
    expect(screen.getByText('Te faltan 3 problemas para retar a Pau.')).toBeInTheDocument();
    await tocar(/^Entrenar$/);
    await tocar(/^d1, torre/);
    await tocar(/^d4, vacía/);
    expect(screen.getByRole('status')).toHaveTextContent('Por ahí no');
    await tocar(/^d1, torre/);
    await tocar(/^d5, dama/);
    expect(screen.getByRole('status')).toHaveTextContent('La dama estaba sola');
    await tocar(/^Siguiente$/);
    await tocar(/^d1, torre/);
    await tocar(/^d8, /);
    await tocar(/^Siguiente$/);
    await tocar(/^b5, caballo/);
    await tocar(/^c7, /);
    await tocar(/^Ver el camino$/);
    expect(screen.getByText(/Ya puedes retar a Pau/)).toBeInTheDocument();
    unmount();
    render(<App almacen={almacenLocal} idioma="en" />);
    expect(screen.getByText(/You can challenge Pau now/)).toBeInTheDocument();
    await tocar(/^Review the puzzles$/);
    expect(screen.getByRole('heading')).toHaveTextContent('Capture the undefended piece');
  });

  it('se puede salir a medias sin perder lo resuelto', async () => {
    render(<App almacen={almacenLocal} idioma="es" />);
    await tocar(/^Entrenar$/);
    await tocar(/^d1, torre/);
    await tocar(/^d5, dama/);
    await tocar(/Volver al camino/);
    expect(screen.getByText('Te faltan 2 problemas para retar a Pau.')).toBeInTheDocument();
  });

  it('tocar una pieza rival no la elige y tocar dos veces la suelta', async () => {
    render(<App almacen={almacenLocal} idioma="es" />);
    await tocar(/^Entrenar$/);
    await tocar(/^d5, dama/);
    expect(screen.getByRole('button', { name: /^d5/ })).toHaveAttribute('aria-pressed', 'false');
    await tocar(/^d1, torre/);
    expect(screen.getByRole('button', { name: /^d1/ })).toHaveAttribute('aria-pressed', 'true');
    await tocar(/^d1, torre/);
    expect(screen.getByRole('button', { name: /^d1/ })).toHaveAttribute('aria-pressed', 'false');
  });
});

describe('almacén local', () => {
  it.each(['{roto', '7', '{"resueltos":"a"}'])('aguanta datos estropeados: %s', (d) => {
    localStorage.setItem('octava:progreso:1', d);
    expect(almacenLocal.leer()).toEqual({ resueltos: [], jefesVencidos: [] });
  });
  it('sigue funcionando si el navegador no deja guardar', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('lleno');
    });
    expect(() => {
      almacenLocal.guardar({ resueltos: ['a'], jefesVencidos: [] });
    }).not.toThrow();
  });
});

it('elige idioma según el navegador', () => {
  expect([idiomaInicial('es-ES'), idiomaInicial('ca'), idiomaInicial('fr')]).toEqual(['es', 'es', 'en']);
});
