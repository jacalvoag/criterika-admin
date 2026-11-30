import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { adminSession, anonymousRefresh, authenticatedRefresh } from '@/test/auth-handlers';
import { renderApp } from '@/test/render-app';
import { mockServer } from '@/test/server';
import { viewRegistry } from './views';

describe('shell del panel (servidor simulado)', () => {
  it('ofrece enlace de salto, banner y región principal en la pantalla de acceso', async () => {
    mockServer.use(anonymousRefresh);
    renderApp(['/ingresar']);

    expect(await screen.findByRole('heading', { level: 1, name: 'Iniciar sesión' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Saltar al contenido principal' })).toHaveAttribute(
      'href',
      '#contenido-principal',
    );
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveAttribute('id', 'contenido-principal');
  });

  it('no muestra menús de vistas no implementadas con sesión activa', async () => {
    mockServer.use(authenticatedRefresh());
    renderApp(['/']);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Panel administrativo' }),
    ).toBeVisible();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    expect(
      screen.getByText(`Sesión iniciada como ${adminSession().administrador.nombre}.`),
    ).toBeVisible();
  });

  it('resuelve rutas inexistentes con una página 404', async () => {
    renderApp(['/no-existe']);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Página no encontrada' }),
    ).toBeVisible();
  });

  it('resuelve /403 con una página de acceso denegado para una sesión activa', async () => {
    mockServer.use(authenticatedRefresh());
    renderApp(['/403']);

    expect(await screen.findByRole('heading', { level: 1, name: 'Acceso denegado' })).toBeVisible();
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
