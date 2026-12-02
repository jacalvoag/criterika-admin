import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useParams } from 'react-router-dom';
import { unitKeys, type AdminUnit } from '@/features/units/api';
import { useAdminResource } from '@/shared/api/queries';
import { moveProps, reorderStartProps, useReorderFocus } from '@/shared/forms/use-reorder-focus';
import { StatusMessage } from '@/shared/ui/StatusMessage';
import { useAdminMutation } from '@/shared/api/use-admin-mutation';
import { useServerFormErrors } from '@/shared/forms/use-server-form-errors';
import { ConflictNotice } from '@/shared/ui/ConflictNotice';
import { DataTable } from '@/shared/ui/DataTable';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorNotice } from '@/shared/ui/ErrorNotice';
import { Notice } from '@/shared/ui/Notice';
import { PageHeader } from '@/shared/ui/PageHeader';
import { ResourceState } from '@/shared/ui/ResourceState';
import { SelectField } from '@/shared/ui/SelectField';
import { TextField } from '@/shared/ui/TextField';
import { createLevel, levelKeys, reorderLevels, type AdminLevel, type AdminLevels } from './api';
import {
  LEVEL_FIELDS,
  levelCreateSchema,
  levelTypeOptions,
  type LevelCreateForm,
} from './level-form';
import { LevelStatusBadge, levelTypeLabel } from './level-status';

function CreateLevelForm({ unitId, unitVersion }: { unitId: string; unitVersion: number }) {
  const form = useForm<LevelCreateForm>({
    resolver: zodResolver(levelCreateSchema),
    defaultValues: { nombre: '', tipo: 'NORMAL' },
  });
  const mutation = useAdminMutation<LevelCreateForm, AdminLevel>({
    request: (values, { idempotencyKey }) =>
      createLevel(unitId, unitVersion, values, idempotencyKey),
    invalidate: [levelKeys.byUnit(unitId), unitKeys.detail(unitId), unitKeys.list],
    onSuccess: () => form.reset(),
  });
  const general = useServerFormErrors(form.setError, mutation.description, LEVEL_FIELDS);

  return (
    <section aria-labelledby="nuevo-nivel" className="panel">
      <h2 id="nuevo-nivel">Nuevo nivel</h2>
      <p className="field__hint">El nivel se agrega al final de la unidad como borrador.</p>
      {mutation.conflict ? (
        <ConflictNotice
          onReload={() => {
            mutation.reset();
          }}
        />
      ) : general ? (
        <ErrorNotice error={general} />
      ) : null}
      <form noValidate onSubmit={form.handleSubmit((values) => mutation.mutate(values))}>
        <TextField
          label="Nombre"
          error={form.formState.errors.nombre?.message}
          {...form.register('nombre')}
        />
        <SelectField
          label="Tipo"
          options={levelTypeOptions}
          error={form.formState.errors.tipo?.message}
          {...form.register('tipo')}
        />
        <button type="submit" className="button" disabled={mutation.isPending}>
          {mutation.isPending ? 'Creando…' : 'Crear nivel'}
        </button>
      </form>
    </section>
  );
}

function LevelsContent({ unit, levels }: { unit: AdminUnit; levels: AdminLevels }) {
  const [reordering, setReordering] = useState(false);
  const [order, setOrder] = useState<AdminLevel[]>([]);
  const locked = unit.estructuraFijada;

  const { message: reorderMessage, moved, entered, left } = useReorderFocus();

  const reorder = useAdminMutation<string[], AdminLevels>({
    request: (ids, { idempotencyKey }) =>
      reorderLevels(unit.id, levels.version, ids, idempotencyKey),
    invalidate: [levelKeys.byUnit(unit.id), unitKeys.detail(unit.id)],
    onSuccess: () => {
      setReordering(false);
      left('Orden guardado.');
    },
  });

  const move = (index: number, delta: number) => {
    const target = index + delta;
    const current = order[index];
    const other = order[target];
    if (!current || !other) return;
    const next = [...order];
    next[index] = other;
    next[target] = current;
    setOrder(next);
    moved(current.id, delta < 0 ? 'up' : 'down', current.nombre, target + 1, order.length);
  };

  const rows = reordering ? order : levels.items;

  return (
    <div className="stack">
      <PageHeader
        title={`Niveles de ${unit.nombre}`}
        description="Secuencia de niveles de la unidad."
        actions={
          reordering || locked ? null : (
            <button
              type="button"
              className="button button--secondary"
              disabled={levels.items.length < 2}
              {...reorderStartProps}
              onClick={() => {
                setOrder(levels.items);
                setReordering(true);
                entered();
              }}
            >
              Reordenar
            </button>
          )
        }
      />
      <p>
        <Link to={`/unidades/${unit.id}`}>Volver a la unidad</Link>
      </p>
      <StatusMessage message={reorderMessage} />
      {locked ? (
        <Notice tone="warning" title="Estructura fijada">
          La unidad ya fue utilizada: no se pueden agregar, quitar ni reordenar niveles.
        </Notice>
      ) : null}
      {reorder.description ? (
        reorder.conflict ? (
          <ConflictNotice
            onReload={() => {
              reorder.reset();
              setReordering(false);
              left('Reordenamiento cancelado.');
            }}
          />
        ) : (
          <ErrorNotice error={reorder.description} />
        )
      ) : null}
      <div className={locked ? 'stack' : 'split'}>
        <div className="stack">
          {reordering ? (
            <div className="toolbar">
              <button
                type="button"
                className="button"
                disabled={reorder.isPending}
                onClick={() => reorder.mutate(order.map((level) => level.id))}
              >
                {reorder.isPending ? 'Guardando…' : 'Guardar orden'}
              </button>
              <button
                type="button"
                className="button button--secondary"
                onClick={() => {
                  reorder.reset();
                  setReordering(false);
                  left('Reordenamiento cancelado.');
                }}
              >
                Cancelar
              </button>
            </div>
          ) : null}
          {rows.length === 0 ? (
            <EmptyState title="Esta unidad aún no tiene niveles">
              <p>Agrega el primer nivel con el formulario «Nuevo nivel».</p>
            </EmptyState>
          ) : (
            <DataTable
              caption="Niveles"
              rows={rows}
              rowKey={(level) => level.id}
              columns={[
                { id: 'orden', header: 'Orden', cell: (level) => level.orden },
                {
                  id: 'nombre',
                  header: 'Nombre',
                  cell: (level) => <Link to={`/niveles/${level.id}`}>{level.nombre}</Link>,
                },
                { id: 'tipo', header: 'Tipo', cell: (level) => levelTypeLabel(level.tipo) },
                {
                  id: 'estado',
                  header: 'Estado',
                  cell: (level) => <LevelStatusBadge estado={level.estado} />,
                },
                {
                  id: 'cambios',
                  header: 'Borrador',
                  cell: (level) =>
                    level.tieneCambiosSinPublicar ? 'Cambios sin publicar' : 'Al día',
                },
                ...(reordering
                  ? [
                      {
                        id: 'mover',
                        header: 'Mover',
                        cell: (level: AdminLevel) => {
                          const index = order.findIndex((candidate) => candidate.id === level.id);
                          return (
                            <span className="toolbar">
                              <button
                                type="button"
                                className="button button--secondary"
                                disabled={index === 0}
                                aria-label={`Subir ${level.nombre}`}
                                {...moveProps(level.id, 'up')}
                                onClick={() => move(index, -1)}
                              >
                                Subir
                              </button>
                              <button
                                type="button"
                                className="button button--secondary"
                                disabled={index === order.length - 1}
                                aria-label={`Bajar ${level.nombre}`}
                                {...moveProps(level.id, 'down')}
                                onClick={() => move(index, 1)}
                              >
                                Bajar
                              </button>
                            </span>
                          );
                        },
                      },
                    ]
                  : []),
              ]}
            />
          )}
        </div>
        {locked ? null : <CreateLevelForm unitId={unit.id} unitVersion={levels.version} />}
      </div>
    </div>
  );
}

export function LevelsPage() {
  const { unitId = '' } = useParams();
  const unit = useAdminResource<AdminUnit>(
    unitKeys.detail(unitId),
    `/admin/units/${encodeURIComponent(unitId)}`,
  );
  const levels = useAdminResource<AdminLevels>(
    levelKeys.byUnit(unitId),
    `/admin/units/${encodeURIComponent(unitId)}/levels`,
  );

  return (
    <ResourceState
      isPending={unit.isPending || levels.isPending}
      error={unit.error ?? levels.error}
      onRetry={() => {
        void unit.refetch();
        void levels.refetch();
      }}
      loadingLabel="Cargando niveles"
    >
      {unit.data && levels.data ? (
        <LevelsContent unit={unit.data.data} levels={levels.data.data} />
      ) : null}
    </ResourceState>
  );
}
