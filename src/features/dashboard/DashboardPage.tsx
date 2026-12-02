import { Link } from 'react-router-dom';
import type { Schema } from '@/api/types';
import { isNavigable, viewRegistry } from '@/app/views';
import { useSession } from '@/features/auth/session-context';
import { formatInstant } from '@/shared/api/format';
import { useAdminResource } from '@/shared/api/queries';
import { isApiError } from '@/shared/http/problem';
import { DataTable } from '@/shared/ui/DataTable';
import { Icon, iconForPath } from '@/shared/ui/icons';
import { Notice } from '@/shared/ui/Notice';
import { PageHeader } from '@/shared/ui/PageHeader';
import { ResourceState } from '@/shared/ui/ResourceState';
import { StatusBadge } from '@/shared/ui/StatusBadge';

type Dashboard = Schema<'Dashboard'>;
type Sanction = Schema<'Sanction'>;

export const dashboardKey = ['admin', 'dashboard'] as const;

const metrics: {
  key: keyof Pick<
    Dashboard,
    | 'jugadores'
    | 'unidadesPublicadas'
    | 'nivelesPublicados'
    | 'sancionesVigentes'
    | 'casosPendientes'
    | 'solicitudesPrivacidadPendientes'
  >;
  label: string;
}[] = [
  { key: 'jugadores', label: 'Jugadores' },
  { key: 'unidadesPublicadas', label: 'Unidades publicadas' },
  { key: 'nivelesPublicados', label: 'Niveles publicados' },
  { key: 'sancionesVigentes', label: 'Sanciones vigentes' },
  { key: 'casosPendientes', label: 'Casos de revisión pendientes' },
  { key: 'solicitudesPrivacidadPendientes', label: 'Solicitudes de privacidad pendientes' },
];

const formatter = new Intl.NumberFormat('es-MX');

function ExpiringSanctions({ sanctions }: { sanctions: Sanction[] }) {
  if (sanctions.length === 0) {
    return <p>No hay suspensiones próximas a vencer.</p>;
  }
  return (
    <DataTable
      caption="Suspensiones por vencer"
      rows={sanctions}
      rowKey={(sanction) => sanction.id}
      columns={[
        {
          id: 'tipo',
          header: 'Tipo',
          cell: (sanction) => (
            <StatusBadge
              label={sanction.tipo === 'TEMPORAL' ? 'Suspensión' : 'Bloqueo'}
              tone="warning"
            />
          ),
        },
        {
          id: 'jugador',
          header: 'Jugador',
          cell: (sanction) => <Link to={`/jugadores/${sanction.jugadorId}`}>Ver expediente</Link>,
        },
        { id: 'inicio', header: 'Inicio', cell: (sanction) => formatInstant(sanction.inicio) },
        { id: 'vence', header: 'Vence', cell: (sanction) => formatInstant(sanction.venceEn) },
      ]}
    />
  );
}

function DashboardData() {
  const query = useAdminResource<Dashboard>(dashboardKey, '/admin/dashboard');
  const forbidden = isApiError(query.error) && query.error.status === 403;

  if (forbidden) {
    return (
      <Notice tone="warning" title="Estadísticas no disponibles">
        Tu cuenta no tiene permiso para consultar las estadísticas del panel.
      </Notice>
    );
  }

  return (
    <ResourceState
      isPending={query.isPending}
      error={query.error}
      onRetry={() => void query.refetch()}
      loadingLabel="Cargando estadísticas"
    >
      {query.data ? (
        <section aria-labelledby="estadisticas-titulo">
          <h2 id="estadisticas-titulo">Estadísticas</h2>
          <p className="field__hint">Generadas el {formatInstant(query.data.data.generadoEn)}</p>
          <ul className="cards">
            {metrics.map((metric) => (
              <li key={metric.key} className="card">
                <p className="card__value">{formatter.format(query.data.data[metric.key])}</p>
                <p className="card__label">{metric.label}</p>
              </li>
            ))}
          </ul>
          <h2>Suspensiones por vencer</h2>
          <ExpiringSanctions sanctions={query.data.data.suspensionesPorVencer} />
        </section>
      ) : null}
    </ResourceState>
  );
}

export function DashboardPage() {
  const session = useSession();
  const links = viewRegistry.filter((view) => isNavigable(view) && view.path !== '/inicio');

  return (
    <div className="stack">
      <PageHeader
        title="Inicio"
        description={session.identity ? `Sesión de ${session.identity.nombre}` : undefined}
      />
      <DashboardData />
      {links.length > 0 ? (
        <section aria-labelledby="accesos-titulo">
          <h2 id="accesos-titulo">Accesos</h2>
          <ul className="shortcuts">
            {links.map((view) => (
              <li key={view.id}>
                <Link className="shortcut" to={view.path}>
                  <Icon name={iconForPath(view.path)} size={22} />
                  <span>{view.nav?.label ?? view.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section aria-labelledby="identidad-titulo" className="panel">
        <h2 id="identidad-titulo">Tu cuenta</h2>
        <dl className="dl">
          <dt>Nombre</dt>
          <dd>{session.identity?.nombre}</dd>
          <dt>Rol</dt>
          <dd>
            {session.identity?.rol === 'ADMINISTRADOR' ? 'Administrador' : session.identity?.rol}
          </dd>
          <dt>Sesión válida hasta</dt>
          <dd>{formatInstant(session.sessionExpiresAt)}</dd>
        </dl>
        <p className="field__hint">
          El servidor valida los permisos en cada acción; si una sección no está autorizada para tu
          cuenta se te informará al abrirla.
        </p>
      </section>
    </div>
  );
}
