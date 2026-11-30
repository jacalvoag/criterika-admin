import type { Schema } from '@/api/types';
import { formatInstant } from '@/shared/api/format';
import { useAdminResource } from '@/shared/api/queries';
import { DataTable } from '@/shared/ui/DataTable';
import { Notice } from '@/shared/ui/Notice';
import { PageHeader } from '@/shared/ui/PageHeader';
import { ResourceState } from '@/shared/ui/ResourceState';
import { StatusBadge } from '@/shared/ui/StatusBadge';

type MaintenanceStatus = Schema<'MaintenanceStatus'>;
type Task = MaintenanceStatus['tareas'][number];

const taskLabels: Record<Task['nombre'], string> = {
  INTENTOS: 'Cierre de intentos',
  DEPURACION: 'Depuración de datos',
  INCONSISTENCIAS: 'Revisión de inconsistencias',
  INACTIVIDAD: 'Control de inactividad',
  ELIMINACIONES: 'Eliminaciones programadas',
};

const stateView: Record<Task['estado'], { label: string; tone: 'success' | 'warning' | 'danger' }> =
  {
    OK: { label: 'Correcta', tone: 'success' },
    PENDIENTE: { label: 'Pendiente', tone: 'warning' },
    ERROR: { label: 'Con error', tone: 'danger' },
  };

const maintenanceKey = ['admin', 'maintenance', 'status'] as const;

export function MaintenancePage() {
  const query = useAdminResource<MaintenanceStatus>(maintenanceKey, '/admin/maintenance/status');
  const tasks = query.data?.data.tareas ?? [];
  const failing = tasks.filter((task) => task.estado === 'ERROR');

  return (
    <div className="stack">
      <PageHeader
        title="Mantenimiento"
        description="Estado de las tareas automáticas. Es de solo lectura: el panel no ejecuta ni reprograma tareas."
        actions={
          <button
            type="button"
            className="button button--secondary"
            onClick={() => void query.refetch()}
          >
            Actualizar
          </button>
        }
      />
      <ResourceState
        isPending={query.isPending}
        error={query.error}
        onRetry={() => void query.refetch()}
        loadingLabel="Cargando estado"
      >
        {failing.length > 0 ? (
          <Notice tone="warning" title="Tareas con incidencias">
            {failing.map((task) => taskLabels[task.nombre]).join(', ')}
          </Notice>
        ) : null}
        <DataTable
          caption="Tareas de mantenimiento"
          rows={tasks}
          rowKey={(task) => task.nombre}
          columns={[
            { id: 'tarea', header: 'Tarea', cell: (task) => taskLabels[task.nombre] },
            {
              id: 'estado',
              header: 'Estado',
              cell: (task) => {
                const view = stateView[task.estado];
                return <StatusBadge label={view.label} tone={view.tone} />;
              },
            },
            { id: 'pendientes', header: 'Pendientes', cell: (task) => String(task.pendientes) },
            {
              id: 'ultima',
              header: 'Última ejecución',
              cell: (task) =>
                task.ultimaEjecucionEn ? formatInstant(task.ultimaEjecucionEn) : 'Nunca',
            },
            {
              id: 'exito',
              header: 'Último éxito',
              cell: (task) => (task.ultimoExitoEn ? formatInstant(task.ultimoExitoEn) : 'Nunca'),
            },
            {
              id: 'error',
              header: 'Código de error',
              cell: (task) => task.codigoError ?? 'Sin error',
            },
          ]}
        />
      </ResourceState>
    </div>
  );
}
