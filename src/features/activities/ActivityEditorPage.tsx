import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { isImplemented } from '@/app/views';
import { levelKeys, type AdminActivities } from '@/features/levels/api';
import { useAdminResource } from '@/shared/api/queries';
import { useAdminMutation } from '@/shared/api/use-admin-mutation';
import { useUnsavedChanges } from '@/shared/forms/use-unsaved-changes';
import type { ErrorDescription } from '@/shared/http/describe-error';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { ConflictNotice } from '@/shared/ui/ConflictNotice';
import { ErrorNotice } from '@/shared/ui/ErrorNotice';
import { Notice } from '@/shared/ui/Notice';
import { PageHeader } from '@/shared/ui/PageHeader';
import { ResourceState } from '@/shared/ui/ResourceState';
import { SelectField } from '@/shared/ui/SelectField';
import { TextAreaField } from '@/shared/ui/TextAreaField';
import { UnsavedChangesDialog } from '@/shared/ui/UnsavedChangesDialog';
import { ActivityTypeFields } from './ActivityFields';
import {
  activityFormSchema,
  activityToForm,
  activityTypeLabel,
  activityTypeOptions,
  emptyActivityForm,
  toActivityInput,
  type ActivityForm,
  type ActivityType,
} from './activity-form';
import {
  activityKeys,
  createActivity,
  removeActivity,
  updateActivity,
  type AdminActivity,
} from './api';

function ServerIssues({ error }: { error: ErrorDescription }) {
  return (
    <div className="stack">
      <ErrorNotice error={error} />
      {error.fieldIssues.length > 0 ? (
        <ul>
          {error.fieldIssues.map((issue) => (
            <li key={`${issue.path}-${issue.message}`}>
              {issue.path}: {issue.message}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function NewActivity({ levelId }: { levelId: string }) {
  const navigate = useNavigate();
  const composition = useAdminResource<AdminActivities>(
    levelKeys.activities(levelId),
    `/admin/levels/${encodeURIComponent(levelId)}/activities`,
  );
  const form = useForm<ActivityForm>({
    resolver: zodResolver(activityFormSchema) as never,
    defaultValues: emptyActivityForm(),
  });
  const tipo = useWatch({ control: form.control, name: 'tipo' });
  const version = composition.data?.data.version ?? null;
  const create = useAdminMutation<ActivityForm, AdminActivity>({
    request: (values, { idempotencyKey }) => {
      if (version === null) throw new Error('Versión del nivel no disponible.');
      return createActivity(levelId, version, toActivityInput(values), idempotencyKey);
    },
    invalidate: [levelKeys.activities(levelId), levelKeys.detail(levelId)],
  });
  const createdId = create.data?.id ?? null;
  const blocker = useUnsavedChanges(form.formState.isDirty && createdId === null);

  useEffect(() => {
    if (createdId) void navigate(`/actividades/${createdId}`, { replace: true });
  }, [createdId, navigate]);

  return (
    <ResourceState
      isPending={composition.isPending}
      error={composition.error}
      onRetry={() => void composition.refetch()}
      loadingLabel="Cargando nivel"
    >
      <div className="stack">
        <PageHeader
          title="Nueva actividad"
          description="La actividad se agrega al final del borrador del nivel."
        />
        <p>
          <Link to={`/niveles/${levelId}`}>Volver al nivel</Link>
        </p>
        {create.conflict ? (
          <ConflictNotice
            onReload={() => {
              create.reset();
              void composition.refetch();
            }}
          />
        ) : create.description ? (
          <ServerIssues error={create.description} />
        ) : null}
        <form noValidate onSubmit={form.handleSubmit((values) => create.mutate(values))}>
          <SelectField
            label="Tipo de actividad"
            options={activityTypeOptions}
            {...form.register('tipo')}
          />
          <TextAreaField
            label="Instrucciones"
            error={form.formState.errors.instrucciones?.message}
            {...form.register('instrucciones')}
          />
          <ActivityTypeFields key={tipo} form={form} tipo={tipo as ActivityType} />
          <button type="submit" className="button" disabled={create.isPending || version === null}>
            {create.isPending ? 'Creando…' : 'Crear actividad'}
          </button>
        </form>
        <UnsavedChangesDialog blocker={blocker} />
      </div>
    </ResourceState>
  );
}

function ActivityEditor({ activity, onReload }: { activity: AdminActivity; onReload: () => void }) {
  const navigate = useNavigate();
  const [confirmRemove, setConfirmRemove] = useState(false);
  const form = useForm<ActivityForm>({
    resolver: zodResolver(activityFormSchema) as never,
    defaultValues: activityToForm(activity),
  });
  const blocker = useUnsavedChanges(form.formState.isDirty);
  const tipo = activity.contenido.tipo as ActivityType;
  const hasBoard = tipo === 'SOPA_LETRAS' || tipo === 'CRUCIGRAMA';

  useEffect(() => {
    form.reset(activityToForm(activity));
  }, [activity, form]);

  const invalidate = [
    activityKeys.detail(activity.id),
    levelKeys.activities(activity.nivelId),
    levelKeys.detail(activity.nivelId),
  ];
  const save = useAdminMutation<ActivityForm, AdminActivity>({
    request: (values, { idempotencyKey }) =>
      updateActivity(activity.id, activity.version, toActivityInput(values), idempotencyKey),
    invalidate,
  });
  const remove = useAdminMutation<void, void>({
    request: (_, { idempotencyKey }) =>
      removeActivity(activity.id, activity.version, idempotencyKey),
    invalidate: [levelKeys.activities(activity.nivelId), levelKeys.detail(activity.nivelId)],
    onSuccess: () => void navigate(`/niveles/${activity.nivelId}`, { replace: true }),
  });
  const conflict = save.conflict || remove.conflict;

  return (
    <div className="stack">
      <PageHeader
        title={`Actividad ${activity.posicion}: ${activityTypeLabel(tipo)}`}
        description="Contenido y soluciones visibles solo para administración."
      />
      <p>
        <Link to={`/niveles/${activity.nivelId}`}>Volver al nivel</Link>
      </p>
      {conflict ? (
        <ConflictNotice
          onReload={() => {
            save.reset();
            remove.reset();
            onReload();
          }}
        />
      ) : null}
      {hasBoard ? (
        <Notice tone="info" title="Tablero">
          {activity.generacion === null
            ? 'Aún no hay un tablero generado para esta actividad.'
            : activity.generacion.aprobada
              ? 'Hay un tablero generado y aprobado.'
              : 'Hay un tablero generado pendiente de aprobación.'}{' '}
          {isImplemented('V09') ? (
            <Link to={`/actividades/${activity.id}/tablero`}>Revisar tablero</Link>
          ) : null}
        </Notice>
      ) : null}
      {save.description && !save.conflict ? <ServerIssues error={save.description} /> : null}
      {remove.description && !remove.conflict ? <ErrorNotice error={remove.description} /> : null}
      <form noValidate onSubmit={form.handleSubmit((values) => save.mutate(values))}>
        <SelectField
          label="Tipo de actividad"
          options={activityTypeOptions}
          value={tipo}
          disabled
          hint="El tipo no se puede cambiar; crea una actividad nueva si necesitas otro tipo."
          onChange={() => undefined}
        />
        <TextAreaField
          label="Instrucciones"
          error={form.formState.errors.instrucciones?.message}
          {...form.register('instrucciones')}
        />
        <ActivityTypeFields form={form} tipo={tipo} />
        <div className="toolbar">
          <button
            type="submit"
            className="button"
            disabled={save.isPending || !form.formState.isDirty}
          >
            {save.isPending ? 'Guardando…' : 'Guardar cambios'}
          </button>
          <button
            type="button"
            className="button button--danger"
            onClick={() => setConfirmRemove(true)}
          >
            Retirar actividad
          </button>
        </div>
        {save.isSuccess && !form.formState.isDirty ? (
          <p role="status" className="field__hint">
            Cambios guardados.
          </p>
        ) : null}
      </form>
      <p className="field__hint">Versión del recurso: {activity.version}.</p>
      {confirmRemove ? (
        <ConfirmDialog
          title="Retirar actividad"
          description="Se retira la actividad del borrador del nivel. Los intentos ya iniciados conservan su secuencia."
          confirmLabel="Retirar"
          tone="danger"
          onConfirm={() => remove.mutateAsync()}
          onClose={() => setConfirmRemove(false)}
        />
      ) : null}
      <UnsavedChangesDialog blocker={blocker} />
    </div>
  );
}

export function NewActivityPage() {
  const { levelId = '' } = useParams();
  return <NewActivity levelId={levelId} />;
}

export function ActivityEditorPage() {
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
        <ActivityEditor activity={query.data.data} onReload={() => void query.refetch()} />
      ) : null}
    </ResourceState>
  );
}
