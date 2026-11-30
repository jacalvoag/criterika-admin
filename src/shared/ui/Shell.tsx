import type { ReactNode } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { RouteAnnouncer } from '@/shared/a11y/RouteAnnouncer';
import { navGroupLabels, navGroupOrder, type NavGroup, type ViewDefinition } from '@/app/views';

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
  identity?: ReactNode;
  actions?: ReactNode;
};

export function Shell({ navItems, identity, actions }: ShellProps) {
  const groups = navGroupOrder
    .map((group) => ({
      group,
      items: navItems.filter((item) => item.group === group),
    }))
    .filter((entry) => entry.items.length > 0);

  return (
    <div className="shell">
      <a className="skip-link" href={`#${MAIN_ID}`}>
        Saltar al contenido principal
      </a>
      <header className="shell__header">
        <p className="shell__brand">Criterika</p>
        <p className="shell__product">Panel administrativo</p>
        <div className="shell__identity">{identity}</div>
        <div className="shell__actions">{actions}</div>
      </header>
      {groups.length > 0 ? (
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
                      {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </nav>
      ) : null}
      <main id={MAIN_ID} className="shell__main" tabIndex={-1}>
        <Outlet />
      </main>
      <RouteAnnouncer mainId={MAIN_ID} />
    </div>
  );
}
