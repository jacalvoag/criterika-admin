import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { isImplemented } from '@/app/views';
import { TermPicker } from '@/features/terms/TermPicker';
import { unitKeys, type AdminUnit } from '@/features/units/api';
import { useAdminResource } from '@/shared/api/queries';
import { moveProps, reorderStartProps, useReorderFocus } from '@/shared/forms/use-reorder-focus';
import { StatusMessage } from '@/shared/ui/StatusMessage';
import { useAdminMutation } from '@/shared/api/use-admin-mutation';
import { useServerFormErrors } from '@/shared/forms/use-server-form-errors';
import { useUnsavedChanges } from '@/shared/forms/use-unsaved-changes';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { ConflictNotice } from '@/shared/ui/ConflictNotice';
import { DataTable } from '@/shared/ui/DataTable';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorNotice } from '@/shared/ui/ErrorNotice';
import { Notice } from '@/shared/ui/Notice';
import { PageHeader } from '@/shared/ui/PageHeader';
import { ResourceState } from '@/shared/ui/ResourceState';
import { SelectField } from '@/shared/ui/SelectField';
import { TextField } from '@/shared/ui/TextField';
import { UnsavedChangesDialog } from '@/shared/ui/UnsavedChangesDialog';
import {
  deleteLevel,
  levelKeys,
  reorderActivities,
  runLevelAction,
  updateLevel,
  type AdminActivities,
  type AdminActivity,
  type AdminLevel,
  type LevelAction,
} from './api';
import {
  LEVEL_FIELDS,
  levelEditSchema,
  levelPatch,
  levelToForm,
  levelTypeOptions,
  type LevelEditForm,
} from './level-form';
import { LevelStatusBadge } from './level-status';

const actionCopy: Record<
  LevelAction,
  { button: string; title: string; description: string; tone: 'default' | 'danger' }
> = {
  publish: {
    button: 'Publicar',
    title: 'Publicar nivel',
    description:
      'El servidor valida la composición completa: de 3 a 6 actividades, máximo dos por tipo, contenido, criterios y tableros aprobados. Publica la revisión del borrador actual.',
    tone: 'default',
  },
  disable: {
    button: 'Deshabilitar',
    title: 'Deshabilitar nivel',
    description:
      'Se bloquean nuevos intentos del nivel. Los intentos ya iniciados pueden terminar y el progreso no se borra.',
    tone: 'danger',
  },
  enable: {
    button: 'Habilitar',
    title: 'Volver a habilitar nivel',
    description: 'El servidor valida que el nivel siga siendo válido antes de habilitarlo.',
    tone: 'default',
  },
};

function actionsFor(level: AdminLevel): LevelAction[] {
  if (level.estado === 'BORRADOR') return ['publish'];
  if (level.estado === 'PUBLICADO') {
    return level.tieneCambiosSinPublicar ? ['publish', 'disable'] : ['disable'];
  }
  return ['enable'];
}

const activityTypeLabels: Record<string, string> = {
  MEMORAMA: 'Memorama',
  PREGUNTAS: 'Preguntas',
  SOPA_LETRAS: 'Sopa de letras',
  CRUCIGRAMA: 'Crucigrama',
  RELACIONAR: 'Relacionar',
};

function CompositionHint({ items }: { items: readonly AdminActivity[] }) {
  const counts = new Map<string, number>();
  for (const activity of items) {
    const tipo = activity.contenido.tipo;
    counts.set(tipo, (counts.get(tipo) ?? 0) + 1);
  }
  const problems: string[] = [];
  if (items.length < 3) problems.push('Faltan actividades: el nivel necesita entre 3 y 6.');
  if (items.length > 6) problems.push('Hay más de 6 actividades.');
  for (const [tipo, total] of counts) {
    if (total > 2) {
      problems.push(`Hay ${total} actividades de ${activityTypeLabels[tipo] ?? tipo}: máximo dos.`);
    }
  }
  if (problems.length === 0) return null;
  return (
    <Notice tone="warning" title="Composición incompleta">
      {problems.join(' ')} El servidor decide al publicar.
    </Notice>
  );
}

function Composition({ level, locked }: { level: AdminLevel; locked: boolean }) {
  const query = useAdminResource<AdminActivities>(
    levelKeys.activities(level.id),
    `/admin/levels/${encodeURIComponent(level.id)}/activities`,
  );
  const [reordering, setReordering] = useState(false);
  const [order, setOrder] = useState<AdminActivity[]>([]);
  const version = query.data?.data.version ?? null;

  const { message: reorderMessage, moved, entered, left } = useReorderFocus();

  const reorder = useAdminMutation<string[], AdminActivities>({
    request: (ids, { idempotencyKey }) =>
      reorderActivities(level.id, version ?? level.version, ids, idempotencyKey),
    invalidate: [levelKeys.activities(level.id), levelKeys.detail(level.id)],
    onSuccess: () => {
      setReordering(false);
      left('Orden guardado.');
    },
  });

  const move = (index: number, delta: number) => {
    const current = order[index];
    const other = order[index + delta];
    if (!current || !other) return;
    const next = [...order];
    next[index] = other;
    next[index + delta] = current;
    setOrder(next);
    moved(
      current.id,
      index + delta > index ? 'down' : 'up',
      `Actividad ${current.posicion}`,
      index + delta + 1,
      order.length,
    );
  };

  return (
    <section aria-labelledby="composicion-nivel" className="panel">
      <StatusMessage message={reorderMessage} />
      <h2 id="composicion-nivel">Composición del borrador</h2>
      <ResourceState
        isPending={query.isPending}
        error={query.error}
        onRetry={() => void query.refetch()}
        loadingLabel="Cargando actividades"
      >
        {query.data ? (
          <>
            <CompositionHint items={query.data.data.items} />
            {reorder.description ? (
              reorder.conflict ? (
                <ConflictNotice
                  onReload={() => {
                    reorder.reset();
                    setReordering(false);
                    void query.refetch();
                  }}
                />
              ) : (
                <ErrorNotice error={reorder.description} />
              )
            ) : null}
            <div className="toolbar">
              {isImplemented('V08') && !locked ? (
                <Link className="button" to={`/niveles/${level.id}/actividades/nueva`}>
                  Agregar actividad
                </Link>
              ) : null}
              {reordering ? (
                <>
                  <button
                    type="button"
                    className="button"
                    disabled={reorder.isPending}
                    onClick={() => reorder.mutate(order.map((activity) => activity.id))}
                  >
                    {reorder.isPending ? 'Guardando…' : 'Guardar orden de actividades'}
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
                </>
              ) : (
                <button
                  type="button"
                  className="button button--secondary"
                  disabled={query.data.data.items.length < 2}
                  {...reorderStartProps}
                  onClick={() => {
                    setOrder(query.data.data.items);
                    setReordering(true);
                    entered();
                  }}
                >
                  Reordenar actividades
                </button>
              )}
            </div>
            {query.data.data.items.length === 0 ? (
              <EmptyState title="El borrador aún no tiene actividades">
                <p>El nivel necesita entre 3 y 6 actividades para poder publicarse.</p>
              </EmptyState>
            ) : (
              <DataTable
                caption="Actividades del borrador"
                rows={reordering ? order : query.data.data.items}
                rowKey={(activity) => activity.id}
                columns={[
                  { id: 'posicion', header: 'Posición', cell: (activity) => activity.posicion },
                  {
                    id: 'tipo',
                    header: 'Tipo',
                    cell: (activity) =>
                      activityTypeLabels[activity.contenido.tipo] ?? activity.contenido.tipo,
                  },
                  {
                    id: 'instrucciones',
                    header: 'Instrucciones',
                    cell: (activity) =>
                      isImplemented('V08') ? (
                        <Link to={`/actividades/${activity.id}`}>{activity.instrucciones}</Link>
                      ) : (
                        activity.instrucciones
                      ),
                  },
                  ...(reordering
                    ? [
                        {
                          id: 'mover',
                          header: 'Mover',
                          cell: (activity: AdminActivity) => {
                            const index = order.findIndex((item) => item.id === activity.id);
                            return (
                              <span className="toolbar">
                                <button
                                  type="button"
                                  className="button button--secondary"
                                  disabled={index === 0}
                                  aria-label={`Subir actividad ${activity.posicion}`}
                                  {...moveProps(activity.id, 'up')}
                                  onClick={() => move(index, -1)}
                                >
                                  Subir
                                </button>
                                <button
                                  type="button"
                                  className="button button--secondary"
                                  disabled={index === order.length - 1}
                                  aria-label={`Bajar actividad ${activity.posicion}`}
                                  {...moveProps(activity.id, 'down')}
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
          </>
        ) : null}
      </ResourceState>
    </section>
  );
}

function LevelEditor({
  level,
  unit,
  onReload,
}: {
  level: AdminLevel;
  unit: AdminUnit | null;
  onReload: () => void;
}) {
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<LevelAction | 'delete' | null>(null);
  const form = useForm<LevelEditForm>({
    resolver: zodResolver(levelEditSchema),
    defaultValues: levelToForm(level),
  });
  const blocker = useUnsavedChanges(form.formState.isDirty);

  useEffect(() => {
    form.reset(levelToForm(level));
  }, [level, form]);

  const invalidate = [
    levelKeys.detail(level.id),
    levelKeys.byUnit(level.unidadId),
    levelKeys.activities(level.id),
  ];
  const save = useAdminMutation<LevelEditForm, AdminLevel>({
    request: (values, { idempotencyKey }) =>
      updateLevel(level.id, level.version, levelPatch(level, values), idempotencyKey),
    invalidate,
  });
  const action = useAdminMutation<{ action: LevelAction; motivo: string }, AdminLevel>({
    request: (variables, { idempotencyKey }) =>
      runLevelAction(level.id, variables.action, level.version, variables.motivo, idempotencyKey),
    invalidate: [...invalidate, unitKeys.detail(level.unidadId), unitKeys.list],
  });
  const remove = useAdminMutation<void, void>({
    request: (_, { idempotencyKey }) => deleteLevel(level.id, level.version, idempotencyKey),
    invalidate: [levelKeys.byUnit(level.unidadId), unitKeys.detail(level.unidadId)],
    onSuccess: () => void navigate(`/unidades/${level.unidadId}/niveles`, { replace: true }),
  });

  const general = useServerFormErrors(form.setError, save.description, LEVEL_FIELDS);
  const available = actionsFor(level);
  const conflict = save.conflict || action.conflict || remove.conflict;
  const selected = dialog && dialog !== 'delete' ? dialog : null;
  const locked = unit?.estructuraFijada ?? false;

  return (
    <div className="stack">
      <PageHeader
        title={level.nombre}
        description={`Nivel ${level.orden} de la unidad${unit ? ` ${unit.nombre}` : ''}`}
        actions={<LevelStatusBadge estado={level.estado} />}
      />
      <p>
        <Link to={`/unidades/${level.unidadId}/niveles`}>Volver a los niveles de la unidad</Link>
      </p>
      {conflict ? (
        <ConflictNotice
          onReload={() => {
            save.reset();
            action.reset();
            remove.reset();
            onReload();
          }}
        />
      ) : null}
      {locked ? (
        <Notice tone="warning" title="Estructura fijada">
          La unidad ya fue utilizada: el tipo del nivel, su posición y su eliminación no se pueden
          cambiar. El servidor valida el resto de correcciones.
        </Notice>
      ) : null}
      <Notice tone="info" title="Borrador y revisión publicada">
        {level.revisionPublicada === null
          ? 'Este nivel aún no tiene una revisión publicada.'
          : `La revisión publicada vigente es la ${level.revisionPublicada}.`}{' '}
        {level.tieneCambiosSinPublicar
          ? 'El borrador tiene cambios que aún no se publican.'
          : 'El borrador coincide con la revisión publicada.'}
      </Notice>
      <section aria-labelledby="datos-nivel" className="panel">
        <h2 id="datos-nivel">Metadatos y términos</h2>
        {general ? <ErrorNotice error={general} /> : null}
        <form noValidate onSubmit={form.handleSubmit((values) => save.mutate(values))}>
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
          <Controller
            control={form.control}
            name="terminosIds"
            render={({ field }) => (
              <TermPicker
                legend="Términos del nivel"
                selected={field.value}
                onChange={(ids) => field.onChange(ids)}
                error={form.formState.errors.terminosIds?.message}
              />
            )}
          />
          <button
            type="submit"
            className="button"
            disabled={save.isPending || !form.formState.isDirty}
          >
            {save.isPending ? 'Guardando…' : 'Guardar cambios'}
          </button>
          {save.isSuccess && !form.formState.isDirty ? (
            <p role="status" className="field__hint">
              Cambios guardados.
            </p>
          ) : null}
        </form>
      </section>
      <Composition level={level} locked={locked} />
      <section aria-labelledby="estado-nivel" className="panel">
        <h2 id="estado-nivel">Publicación y estado</h2>
        {action.description && !action.conflict ? <ErrorNotice error={action.description} /> : null}
        {remove.description && !remove.conflict ? <ErrorNotice error={remove.description} /> : null}
        <div className="toolbar">
          {available.map((item) => (
            <button
              key={item}
              type="button"
              className={actionCopy[item].tone === 'danger' ? 'button button--danger' : 'button'}
              onClick={() => {
                action.reset();
                setDialog(item);
              }}
              disabled={form.formState.isDirty}
            >
              {item === 'publish' && level.estado === 'PUBLICADO'
                ? 'Publicar revisión'
                : actionCopy[item].button}
            </button>
          ))}
          {level.estado === 'BORRADOR' ? (
            <button
              type="button"
              className="button button--secondary"
              onClick={() => setDialog('delete')}
            >
              Eliminar borrador
            </button>
          ) : null}
        </div>
        {form.formState.isDirty ? (
          <p className="field__hint">Guarda o descarta los cambios antes de cambiar el estado.</p>
        ) : null}
        <p className="field__hint">
          Eliminar solo procede para borradores nunca publicados de una unidad sin estructura
          fijada; el servidor rechaza el resto y explica el motivo. Versión del recurso:{' '}
          {level.version}.
        </p>
      </section>
      {selected ? (
        <ConfirmDialog
          title={actionCopy[selected].title}
          description={actionCopy[selected].description}
          confirmLabel={actionCopy[selected].button}
          requireReason
          tone={actionCopy[selected].tone}
          onConfirm={(motivo) => action.mutateAsync({ action: selected, motivo })}
          onClose={() => setDialog(null)}
        />
      ) : null}
      {dialog === 'delete' ? (
        <ConfirmDialog
          title="Eliminar borrador"
          description="Se elimina el nivel de la secuencia de la unidad. Esta acción no se puede deshacer."
          confirmLabel="Eliminar"
          tone="danger"
          onConfirm={() => remove.mutateAsync()}
          onClose={() => setDialog(null)}
        />
      ) : null}
      <UnsavedChangesDialog blocker={blocker} />
    </div>
  );
}

export function LevelEditorPage() {
  const { levelId = '' } = useParams();
  const level = useAdminResource<AdminLevel>(
    levelKeys.detail(levelId),
    `/admin/levels/${encodeURIComponent(levelId)}`,
  );
  const unitId = level.data?.data.unidadId ?? '';
  const unit = useAdminResource<AdminUnit>(
    unitKeys.detail(unitId),
    `/admin/units/${encodeURIComponent(unitId)}`,
    { enabled: unitId !== '' },
  );

  return (
    <ResourceState
      isPending={level.isPending}
      error={level.error}
      onRetry={() => void level.refetch()}
      loadingLabel="Cargando nivel"
    >
      {level.data ? (
        <LevelEditor
          level={level.data.data}
          unit={unit.data?.data ?? null}
          onReload={() => {
            void level.refetch();
            void unit.refetch();
          }}
        />
      ) : null}
    </ResourceState>
  );
}
