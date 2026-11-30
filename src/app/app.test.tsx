import { render, screen } from '@testing-library/react';
import { RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { createTestRouter } from './router';
import { viewRegistry } from './views';

describe('shell del panel', () => {
  it('ofrece enlace para saltar al contenido, banner y región principal', () => {
    render(<RouterProvider router={createTestRouter(['/'])} />);

    expect(screen.getByRole('link', { name: 'Saltar al contenido principal' })).toHaveAttribute(
      'href',
      '#contenido-principal',
    );
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveAttribute('id', 'contenido-principal');
    expect(screen.getByRole('heading', { level: 1, name: 'Panel administrativo' })).toBeVisible();
  });

  it('no muestra menús de vistas todavía no implementadas', () => {
    render(<RouterProvider router={createTestRouter(['/'])} />);

    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  it('resuelve rutas inexistentes con una página 404', () => {
    render(<RouterProvider router={createTestRouter(['/no-existe'])} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Página no encontrada' })).toBeVisible();
  });

  it('resuelve /403 con una página de acceso denegado', () => {
    render(<RouterProvider router={createTestRouter(['/403'])} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Acceso denegado' })).toBeVisible();
  });
});

describe('registro de vistas', () => {
  it('contiene las 23 vistas con identificadores únicos', () => {
    const ids = viewRegistry.map((view) => view.id);
    expect(ids).toHaveLength(23);
    expect(new Set(ids).size).toBe(23);
    expect(ids[0]).toBe('V01');
    expect(ids[22]).toBe('V23');
  });
});
