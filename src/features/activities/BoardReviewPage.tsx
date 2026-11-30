import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { levelKeys } from '@/features/levels/api';
import { useAdminResource } from '@/shared/api/queries';
import { useAdminMutation } from '@/shared/api/use-admin-mutation';
import { formatInstant } from '@/shared/api/format';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { ConflictNotice } from '@/shared/ui/ConflictNotice';
import { DataTable } from '@/shared/ui/DataTable';
import { ErrorNotice } from '@/shared/ui/ErrorNotice';
import { Notice } from '@/shared/ui/Notice';
import { PageHeader } from '@/shared/ui/PageHeader';
import { ResourceState } from '@/shared/ui/ResourceState';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { activityTypeLabel } from './activity-form';
import {
  activityKeys,
  approveBoard,
  generateBoard,
  type AdminActivity,
  type BoardGeneration,
} from './api';

function BoardGrid({ generation }: { generation: BoardGeneration }) {
  return (
    <div className="table-wrap">
      <table className="board" aria-label="Distribución generada">
        <tbody>
          {generation.cuadricula.map((row, rowIndex) => (
            <tr key={`fila-${rowIndex}`}>
              <th scope="row" className="visually-hidden">
                Fila {rowIndex + 1}
              </th>
              {Array.from(row).map((cell, columnIndex) => (
                <td
                  key={`celda-${rowIndex}-${columnIndex}`}
                  className={cell === '#' ? 'board__cell board__cell--block' : 'board__cell'}
                  aria-label={cell === '#' ? 'Casilla bloqueada' : `Letra ${cell}`}
                >
                  {cell === '#' ? '' : cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function BoardReview({ activity, onReload }: { activity: AdminActivity; onReload: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const tipo = activity.contenido.tipo;
  const generation = activity.generacion;
  const invalidate = [activityKeys.detail(activity.id), levelKeys.activities(activity.nivelId)];

  const generate = useAdminMutation<void, BoardGeneration>({
    request: (_, { idempotencyKey }) =>
      generateBoard(activity.id, activity.version, idempotencyKey),
    invalidate,
  });
  const approve = useAdminMutation<string, AdminActivity>({
    request: (generationId, { idempotencyKey }) =>
      approveBoard(activity.id, activity.version, generationId, idempotencyKey),
    invalidate,
  });

  const conflict = generate.conflict || approve.conflict;

  if (tipo !== 'SOPA_LETRAS' && tipo !== 'CRUCIGRAMA') {
    return (
      <div className="stack">
        <PageHeader title="Revisión de tablero" />
        <Notice tone="info" title="No aplica">
          Esta actividad es de tipo {activityTypeLabel(tipo)} y no usa tablero.
        </Notice>
        <p>
          <Link to={`/actividades/${activity.id}`}>Volver a la actividad</Link>
        </p>
      </div>
    );
  }

  return (
    <div className="stack">
      <PageHeader
        title={`Revisión de tablero: ${activityTypeLabel(tipo)}`}
        description="Genera una distribución válida, revisa sus soluciones y apruébala. La aprobación no publica el nivel."
        actions={
          generation ? (
            <StatusBadge
              label={generation.aprobada ? 'Aprobado' : 'Pendiente de aprobación'}
              tone={generation.aprobada ? 'success' : 'warning'}
            />
          ) : null
        }
      />
      <p>
        <Link to={`/actividades/${activity.id}`}>Volver a la actividad</Link>
      </p>
      {conflict ? (
        <ConflictNotice
          onReload={() => {
            generate.reset();
            approve.reset();
            onReload();
          }}
        />
      ) : null}
      {generate.description && !generate.conflict ? (
        <ErrorNotice error={generate.description} />
      ) : null}
      {approve.description && !approve.conflict ? (
        <ErrorNotice error={approve.description} />
      ) : null}
      <div className="toolbar">
        <button
          type="button"
          className="button"
          disabled={generate.isPending}
          onClick={() => generate.mutate()}
        >
          {generate.isPending
            ? 'Generando…'
            : generation
              ? 'Generar otra distribución'
              : 'Generar tablero'}
        </button>
        {generation && !generation.aprobada ? (
          <button
            type="button"
            className="button button--secondary"
            onClick={() => {
              approve.reset();
              setConfirming(true);
            }}
          >
            Aprobar esta distribución
          </button>
        ) : null}
      </div>
      {generation === null ? (
        <Notice tone="info" title="Sin tablero generado">
          Genera un tablero para revisar la distribución y las soluciones.
        </Notice>
      ) : (
        <>
          <p className="field__hint">
            {generation.filas} filas por {generation.columnas} columnas. Generado el{' '}
            {formatInstant(generation.generadaEn)}.
          </p>
          <BoardGrid generation={generation} />
          <DataTable
            caption="Ubicaciones de las palabras"
            rows={generation.ubicaciones}
            rowKey={(placement) => placement.palabraId}
            columns={[
              { id: 'palabra', header: 'Palabra', cell: (placement) => placement.textoNormalizado },
              {
                id: 'inicio',
                header: 'Inicio',
                cell: (placement) =>
                  `Fila ${placement.inicio.fila + 1}, columna ${placement.inicio.columna + 1}`,
              },
              {
                id: 'orientacion',
                header: 'Orientación',
                cell: (placement) =>
                  placement.orientacion === 'HORIZONTAL' ? 'Horizontal' : 'Vertical',
              },
            ]}
          />
        </>
      )}
      {confirming && generation ? (
        <ConfirmDialog
          title="Aprobar distribución"
          description="Se aprueba solo la distribución vigente mostrada. Si cambias palabras o dimensiones, deberás generar y aprobar otra."
          confirmLabel="Aprobar"
          onConfirm={() => approve.mutateAsync(generation.id)}
          onClose={() => setConfirming(false)}
        />
      ) : null}
    </div>
  );
}

export function BoardReviewPage() {
  const { activityId = '' } = useParams();
  const query = useAdminResource<AdminActivity>(
    activityKeys.detail(activityId),
    `/admin/activities/${encodeURIComponent(activityId)}`,
  );

  return (
    <ResourceState
      isPending={query.isPending}
      error={query.error}
      onRetry={() => void query.refetch()}
      loadingLabel="Cargando actividad"
    >
      {query.data ? (
        <BoardReview activity={query.data.data} onReload={() => void query.refetch()} />
      ) : null}
    </ResourceState>
  );
}
