import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import type { Schema } from '@/api/types';
import { moveProps, reorderStartProps, useReorderFocus } from '@/shared/forms/use-reorder-focus';
import { StatusMessage } from '@/shared/ui/StatusMessage';
import { useAdminMutation } from '@/shared/api/use-admin-mutation';
import { useCursorList } from '@/shared/api/queries';
import { useServerFormErrors } from '@/shared/forms/use-server-form-errors';
import { ConflictNotice } from '@/shared/ui/ConflictNotice';
import { DataTable } from '@/shared/ui/DataTable';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorNotice } from '@/shared/ui/ErrorNotice';
import { LoadMore } from '@/shared/ui/LoadMore';
import { PageHeader } from '@/shared/ui/PageHeader';
import { ResourceState } from '@/shared/ui/ResourceState';
import { TextAreaField } from '@/shared/ui/TextAreaField';
import { TextField } from '@/shared/ui/TextField';
import { createUnit, reorderUnits, unitKeys, type AdminUnit } from './api';
import { unitFormSchema, type UnitForm } from './unit-form';
import { UnitStatusBadge } from './unit-status';

type UnitsPage = Schema<'AdminUnits'>;

const UNIT_FIELDS = ['nombre', 'descripcion'];

function CreateUnitForm({ onCreated }: { onCreated: (unit: AdminUnit) => void }) {
  const form = useForm<UnitForm>({
    resolver: zodResolver(unitFormSchema),
    defaultValues: { nombre: '', descripcion: '' },
  });
  const mutation = useAdminMutation<UnitForm, AdminUnit>({
    request: (values, { idempotencyKey }) => createUnit(values, idempotencyKey),
    invalidate: [unitKeys.list],
    onSuccess: (unit) => {
      form.reset();
      onCreated(unit);
    },
  });
  const general = useServerFormErrors(form.setError, mutation.description, UNIT_FIELDS);

  return (
    <section aria-labelledby="nueva-unidad" className="panel">
      <h2 id="nueva-unidad">Nueva unidad</h2>
      <p className="field__hint">La unidad se crea al final del catálogo como borrador.</p>
      {general ? <ErrorNotice error={general} /> : null}
      <form noValidate onSubmit={form.handleSubmit((values) => mutation.mutate(values))}>
        <TextField
          label="Nombre"
          error={form.formState.errors.nombre?.message}
          {...form.register('nombre')}
        />
        <TextAreaField
          label="Descripción"
          error={form.formState.errors.descripcion?.message}
          {...form.register('descripcion')}
        />
        <button type="submit" className="button" disabled={mutation.isPending}>
          {mutation.isPending ? 'Creando…' : 'Crear unidad'}
        </button>
      </form>
    </section>
  );
}

export function UnitsPage() {
  const navigate = useNavigate();
  const [reordering, setReordering] = useState(false);
  const [order, setOrder] = useState<AdminUnit[]>([]);
  const list = useCursorList<AdminUnit, UnitsPage>(unitKeys.list, '/admin/units', { limit: 100 });
  const catalogVersion = list.data?.pages[0]?.versionCatalogo ?? null;
  const allLoaded = !list.hasNextPage;

  const { message: reorderMessage, moved, entered, left } = useReorderFocus();

  const reorder = useAdminMutation<{ ids: string[]; version: number }, UnitsPage>({
    request: (variables, { idempotencyKey }) =>
      reorderUnits(variables.ids, variables.version, idempotencyKey),
    invalidate: [unitKeys.list],
    onSuccess: () => {
      setReordering(false);
      left('Orden guardado.');
    },
  });

  const startReorder = () => {
    setOrder(list.items);
    setReordering(true);
    entered();
  };

  const move = (index: number, delta: number) => {
    const target = index + delta;
    const current = order[index];
    const other = order[target];
    if (!current || !other || current.estructuraFijada || other.estructuraFijada) return;
    const next = [...order];
    next[index] = other;
    next[target] = current;
    setOrder(next);
    moved(current.id, delta < 0 ? 'up' : 'down', current.nombre, target + 1, order.length);
  };

  const rows = reordering ? order : list.items;

  return (
    <div className="stack">
      <PageHeader
        title="Unidades"
        description="Catálogo de unidades de aprendizaje. Las unidades con estructura fijada no se pueden reordenar."
        actions={
          reordering ? null : (
            <button
              type="button"
              className="button button--secondary"
              onClick={startReorder}
              {...reorderStartProps}
              disabled={!allLoaded || list.items.length < 2 || catalogVersion === null}
            >
              Reordenar
            </button>
          )
        }
      />
      <StatusMessage message={reorderMessage} />
      {reorder.description ? (
        reorder.conflict ? (
          <ConflictNotice
            onReload={() => {
              reorder.reset();
              setReordering(false);
              void list.refetch();
            }}
          />
        ) : (
          <ErrorNotice error={reorder.description} />
        )
      ) : null}
      {reordering ? (
        <div className="toolbar">
          <button
            type="button"
            className="button"
            disabled={reorder.isPending || catalogVersion === null}
            onClick={() =>
              catalogVersion !== null &&
              reorder.mutate({ ids: order.map((unit) => unit.id), version: catalogVersion })
            }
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
      <div className="split">
        <div className="stack">
          <ResourceState
            isPending={list.isPending}
            error={list.error}
            onRetry={() => void list.refetch()}
            loadingLabel="Cargando unidades"
          >
            {rows.length === 0 ? (
              <EmptyState title="Aún no hay unidades">
                <p>Crea la primera unidad con el formulario «Nueva unidad».</p>
              </EmptyState>
            ) : (
              <DataTable
                caption="Unidades"
                rows={rows}
                rowKey={(unit) => unit.id}
                columns={[
                  { id: 'orden', header: 'Orden', cell: (unit) => unit.orden },
                  {
                    id: 'nombre',
                    header: 'Nombre',
                    cell: (unit) => <Link to={`/unidades/${unit.id}`}>{unit.nombre}</Link>,
                  },
                  {
                    id: 'estado',
                    header: 'Estado',
                    cell: (unit) => <UnitStatusBadge estado={unit.estado} />,
                  },
                  {
                    id: 'estructura',
                    header: 'Estructura',
                    cell: (unit) => (unit.estructuraFijada ? 'Fijada' : 'Editable'),
                  },
                  { id: 'niveles', header: 'Niveles', cell: (unit) => unit.nivelesIds.length },
                  ...(reordering
                    ? [
                        {
                          id: 'mover',
                          header: 'Mover',
                          cell: (unit: AdminUnit) => {
                            const index = order.findIndex((candidate) => candidate.id === unit.id);
                            return (
                              <span className="toolbar">
                                <button
                                  type="button"
                                  className="button button--secondary"
                                  disabled={unit.estructuraFijada || index === 0}
                                  aria-label={`Subir ${unit.nombre}`}
                                  {...moveProps(unit.id, 'up')}
                                  onClick={() => move(index, -1)}
                                >
                                  Subir
                                </button>
                                <button
                                  type="button"
                                  className="button button--secondary"
                                  disabled={unit.estructuraFijada || index === order.length - 1}
                                  aria-label={`Bajar ${unit.nombre}`}
                                  {...moveProps(unit.id, 'down')}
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
            <LoadMore
              hasMore={Boolean(list.hasNextPage)}
              isLoading={list.isFetchingNextPage}
              onLoadMore={() => void list.fetchNextPage()}
            />
          </ResourceState>
        </div>
        <CreateUnitForm onCreated={(unit) => void navigate(`/unidades/${unit.id}`)} />
      </div>
    </div>
  );
}
