import type { ReactNode } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { RouteAnnouncer } from '@/shared/a11y/RouteAnnouncer';
import { navGroupLabels, navGroupOrder, type NavGroup, type ViewDefinition } from '@/app/views';
import jaguar from '@/assets/brand/jaguar.png';
import logo from '@/assets/brand/logo.png';
import { Icon, iconForPath } from './icons';

export const MAIN_ID = 'contenido-principal';

export type ShellNavItem = {
  group: NavGroup;
  label: string;
  path: string;
};

export function buildNavItems(views: readonly ViewDefinition[]): ShellNavItem[] {
  return views.flatMap((view) =>
    view.nav ? [{ group: view.nav.group, label: view.nav.label, path: view.path }] : [],
  );
}

type ShellProps = {
  navItems: readonly ShellNavItem[];
  identityName?: string | null;
  actions?: ReactNode;
  banner?: ReactNode;
};

function initialsOf(name: string): string {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
  return letters || 'A';
}

export function Shell({ navItems, identityName, actions, banner }: ShellProps) {
  const groups = navGroupOrder
    .map((group) => ({
      group,
      items: navItems.filter((item) => item.group === group),
    }))
    .filter((entry) => entry.items.length > 0);
  const authenticated = groups.length > 0;

  return (
    <div className={authenticated ? 'shell' : 'shell shell--access'}>
      <a className="skip-link" href={`#${MAIN_ID}`}>
        Saltar al contenido principal
      </a>
      {authenticated ? (
        <aside className="shell__side">
          <div className="shell__brand">
            <img className="shell__logo" src={logo} alt="Criterika" width={102} height={40} />
            <p className="shell__chip">Panel de administración</p>
          </div>
          <nav className="shell__nav" aria-label="Navegación principal">
            {groups.map(({ group, items }) => (
              <section key={group} aria-labelledby={`nav-${group}`}>
                <h2 id={`nav-${group}`} className="shell__nav-heading">
                  {navGroupLabels[group]}
                </h2>
                <ul className="shell__nav-list">
                  {items.map((item) => (
                    <li key={item.path}>
                      <NavLink to={item.path} className="shell__nav-link">
                        <Icon name={iconForPath(item.path)} />
                        <span>{item.label}</span>
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </nav>
        </aside>
      ) : (
        <header className="shell__brand-panel">
          <div className="shell__brand-logo">
            <img src={logo} alt="Criterika" width={220} height={86} />
          </div>
          <img className="shell__mascot" src={jaguar} alt="" width={220} height={220} />
          <p className="shell__chip shell__chip--accent">Panel de administración</p>
          <p className="shell__tagline">
            Contenido, jugadores y moderación de Criterika en un solo lugar.
          </p>
        </header>
      )}
      <div className="shell__body">
        {authenticated ? (
          <header className="shell__topbar">
            <div className="shell__session">
              <span className="shell__avatar" aria-hidden="true">
                {initialsOf(identityName ?? '')}
              </span>
              <p className="shell__identity">
                <span className="visually-hidden">Administrador: </span>
                {identityName}
              </p>
            </div>
            <div className="shell__actions">{actions}</div>
          </header>
        ) : null}
        {banner ? <div className="shell__banner">{banner}</div> : null}
        <main id={MAIN_ID} className="shell__main" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
      <RouteAnnouncer mainId={MAIN_ID} />
    </div>
  );
}
