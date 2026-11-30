import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { isImplemented } from '@/app/views';
import { useAdminResource } from '@/shared/api/queries';
import { useAdminMutation } from '@/shared/api/use-admin-mutation';
import { useServerFormErrors } from '@/shared/forms/use-server-form-errors';
import { useUnsavedChanges } from '@/shared/forms/use-unsaved-changes';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { ConflictNotice } from '@/shared/ui/ConflictNotice';
import { ErrorNotice } from '@/shared/ui/ErrorNotice';
import { Notice } from '@/shared/ui/Notice';
import { PageHeader } from '@/shared/ui/PageHeader';
import { ResourceState } from '@/shared/ui/ResourceState';
import { TextAreaField } from '@/shared/ui/TextAreaField';
import { TextField } from '@/shared/ui/TextField';
import { UnsavedChangesDialog } from '@/shared/ui/UnsavedChangesDialog';
import {
  deleteUnit,
  runUnitAction,
  unitKeys,
  updateUnit,
  type AdminUnit,
  type UnitAction,
} from './api';
import { unitFormSchema, type UnitForm } from './unit-form';
import { UnitStatusBadge } from './unit-status';

const UNIT_FIELDS = ['nombre', 'descripcion'];

const actionCopy: Record<
  UnitAction,
  { button: string; title: string; description: string; tone: 'default' | 'danger' }
> = {
  publish: {
    button: 'Publicar',
    title: 'Publicar unidad',
    description:
      'El servidor validará que la unidad tenga niveles publicados, un único nivel final y una carta publicada completa.',
    tone: 'default',
  },
  disable: {
    button: 'Deshabilitar',
    title: 'Deshabilitar unidad',
    description:
      'Se bloquea la progresión hacia esta unidad. Los intentos ya abiertos pueden terminarse y el progreso no se borra.',
    tone: 'danger',
  },
  enable: {
    button: 'Habilitar',
    title: 'Volver a habilitar unidad',
    description:
      'El servidor valida las dependencias de la unidad. No se saltan prerrequisitos ni se entregan recompensas.',
    tone: 'default',
  },
};

function actionFor(estado: AdminUnit['estado']): UnitAction {
  if (estado === 'BORRADOR') return 'publish';
  if (estado === 'PUBLICADO') return 'disable';
  return 'enable';
}

type EditorProps = {
  unit: AdminUnit;
  onReload: () => void;
};

function UnitEditor({ unit, onReload }: EditorProps) {
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<'action' | 'delete' | null>(null);
  const form = useForm<UnitForm>({
    resolver: zodResolver(unitFormSchema),
    defaultValues: { nombre: unit.nombre, descripcion: unit.descripcion },
  });
  const blocker = useUnsavedChanges(form.formState.isDirty);

  useEffect(() => {
    form.reset({ nombre: unit.nombre, descripcion: unit.descripcion });
  }, [unit.version, unit.nombre, unit.descripcion, form]);

  const save = useAdminMutation<UnitForm, AdminUnit>({
    request: (values, { idempotencyKey }) =>
      updateUnit(unit.id, unit.version, values, idempotencyKey),
    invalidate: [unitKeys.list, unitKeys.detail(unit.id)],
  });
  const action = useAdminMutation<{ action: UnitAction; motivo: string }, AdminUnit>({
    request: (variables, { idempotencyKey }) =>
      runUnitAction(unit.id, variables.action, unit.version, variables.motivo, idempotencyKey),
    invalidate: [unitKeys.list, unitKeys.detail(unit.id)],
  });
  const remove = useAdminMutation<void, void>({
    request: (_, { idempotencyKey }) => deleteUnit(unit.id, unit.version, idempotencyKey),
    invalidate: [unitKeys.list],
    onSuccess: () => void navigate('/unidades', { replace: true }),
  });

  const general = useServerFormErrors(form.setError, save.description, UNIT_FIELDS);
  const nextAction = actionFor(unit.estado);
  const copy = actionCopy[nextAction];
  const conflict = save.conflict || action.conflict || remove.conflict;

  return (
    <div className="stack">
      <PageHeader
        title={unit.nombre}
        description={`Unidad en posición ${unit.orden}`}
        actions={<UnitStatusBadge estado={unit.estado} />}
      />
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
      {unit.estructuraFijada ? (
        <Notice tone="warning" title="Estructura fijada">
          Esta unidad ya fue utilizada. Sus niveles, orden, final y carta no se pueden reorganizar;
          solo se corrigen nombre y descripción.
        </Notice>
      ) : null}
      {unit.advertencias.length > 0 ? (
        <Notice tone="warning" title="Advertencias del servidor">
          {unit.advertencias.join(' ')}
        </Notice>
      ) : null}
      <section aria-labelledby="datos-titulo" className="panel">
        <h2 id="datos-titulo">Datos de la unidad</h2>
        {general ? <ErrorNotice error={general} /> : null}
        <form noValidate onSubmit={form.handleSubmit((values) => save.mutate(values))}>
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
      <section aria-labelledby="estructura-titulo" className="panel">
        <h2 id="estructura-titulo">Estructura</h2>
        <dl className="dl">
          <dt>Niveles</dt>
          <dd>{unit.nivelesIds.length}</dd>
          <dt>Carta</dt>
          <dd>{unit.cartaId ? 'Asociada' : 'Sin carta'}</dd>
        </dl>
        <ul>
          {isImplemented('V06') ? (
            <li>
              <Link to={`/unidades/${unit.id}/niveles`}>Administrar niveles</Link>
            </li>
          ) : null}
          {isImplemented('V12') ? (
            <li>
              <Link to={`/unidades/${unit.id}/carta`}>Administrar carta</Link>
            </li>
          ) : null}
        </ul>
      </section>
      <section aria-labelledby="estado-titulo" className="panel">
        <h2 id="estado-titulo">Publicación y estado</h2>
        {action.description && !action.conflict ? <ErrorNotice error={action.description} /> : null}
        {remove.description && !remove.conflict ? <ErrorNotice error={remove.description} /> : null}
        <div className="toolbar">
          <button
            type="button"
            className={copy.tone === 'danger' ? 'button button--danger' : 'button'}
            onClick={() => setDialog('action')}
            disabled={form.formState.isDirty}
          >
            {copy.button}
          </button>
          {unit.estado === 'BORRADOR' ? (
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
          Eliminar solo procede para borradores nunca utilizados; el servidor rechaza el resto y
          explica el motivo. Versión del recurso: {unit.version}.
        </p>
      </section>
      {dialog === 'action' ? (
        <ConfirmDialog
          title={copy.title}
          description={copy.description}
          confirmLabel={copy.button}
          requireReason
          tone={copy.tone}
          onConfirm={(motivo) => action.mutateAsync({ action: nextAction, motivo })}
          onClose={() => setDialog(null)}
        />
      ) : null}
      {dialog === 'delete' ? (
        <ConfirmDialog
          title="Eliminar borrador"
          description="Se elimina la unidad y sus borradores hijos sin adquisiciones. Esta acción no se puede deshacer."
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

export function UnitEditorPage() {
  const { unitId = '' } = useParams();
  const query = useAdminResource<AdminUnit>(
    unitKeys.detail(unitId),
    `/admin/units/${encodeURIComponent(unitId)}`,
  );

  return (
    <ResourceState
      isPending={query.isPending}
      error={query.error}
      onRetry={() => void query.refetch()}
      loadingLabel="Cargando unidad"
    >
      {query.data ? (
        <UnitEditor unit={query.data.data} onReload={() => void query.refetch()} />
      ) : null}
    </ResourceState>
  );
}
