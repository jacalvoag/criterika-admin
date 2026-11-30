import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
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
  createTerm,
  deleteTerm,
  runTermAction,
  termKeys,
  updateTerm,
  type AdminTerm,
  type TermAction,
} from './api';
import {
  emptyTermForm,
  formToInput,
  TERM_FIELDS,
  termFormSchema,
  termToForm,
  type TermForm,
} from './term-form';
import { TermStatusBadge } from './term-status';

const actionCopy: Record<
  TermAction,
  { button: string; title: string; description: string; tone: 'default' | 'danger' }
> = {
  publish: {
    button: 'Publicar',
    title: 'Publicar término',
    description:
      'El servidor exige definición y ejemplo completos. Si el término ya estaba publicado, la corrección se aplica a quienes ya lo desbloquearon sin quitar adquisiciones.',
    tone: 'default',
  },
  disable: {
    button: 'Deshabilitar',
    title: 'Deshabilitar término',
    description:
      'Se bloquean nuevos desbloqueos. Los términos ya obtenidos siguen visibles y los intentos en curso pueden terminar.',
    tone: 'danger',
  },
  enable: {
    button: 'Habilitar',
    title: 'Volver a habilitar término',
    description: 'El término vuelve a poder desbloquearse. El servidor valida que esté completo.',
    tone: 'default',
  },
};

function actionsFor(term: AdminTerm): TermAction[] {
  if (term.estado === 'BORRADOR') return ['publish'];
  if (term.estado === 'PUBLICADO') {
    return term.tieneCambiosSinPublicar ? ['publish', 'disable'] : ['disable'];
  }
  return ['enable'];
}

type FieldsProps = {
  form: ReturnType<typeof useForm<TermForm>>;
};

function TermFields({ form }: FieldsProps) {
  const errors = form.formState.errors;
  return (
    <>
      <TextField label="Nombre" error={errors.nombre?.message} {...form.register('nombre')} />
      <TextField
        label="Categoría"
        error={errors.categoria?.message}
        {...form.register('categoria')}
      />
      <TextAreaField
        label="Definición"
        error={errors.definicion?.message}
        {...form.register('definicion')}
      />
      <TextAreaField
        label="Ejemplo"
        error={errors.ejemplo?.message}
        {...form.register('ejemplo')}
      />
      <TextField
        label="Fuente (URL, opcional)"
        type="url"
        error={errors.fuenteUrl?.message}
        {...form.register('fuenteUrl')}
      />
    </>
  );
}

function NewTerm() {
  const navigate = useNavigate();
  const form = useForm<TermForm>({
    resolver: zodResolver(termFormSchema),
    defaultValues: emptyTermForm(),
  });
  const create = useAdminMutation<TermForm, AdminTerm>({
    request: (values, { idempotencyKey }) => createTerm(formToInput(values), idempotencyKey),
    invalidate: [termKeys.list],
  });
  const createdId = create.data?.id ?? null;
  const blocker = useUnsavedChanges(form.formState.isDirty && createdId === null);

  useEffect(() => {
    if (createdId) void navigate(`/diccionario/${createdId}`, { replace: true });
  }, [createdId, navigate]);

  const general = useServerFormErrors(form.setError, create.description, TERM_FIELDS);

  return (
    <div className="stack">
      <PageHeader
        title="Nuevo término"
        description="Se crea como borrador; publícalo desde su editor cuando esté completo."
      />
      <section aria-labelledby="datos-termino" className="panel">
        <h2 id="datos-termino">Datos del término</h2>
        {general ? <ErrorNotice error={general} /> : null}
        <form noValidate onSubmit={form.handleSubmit((values) => create.mutate(values))}>
          <TermFields form={form} />
          <button type="submit" className="button" disabled={create.isPending}>
            {create.isPending ? 'Creando…' : 'Crear término'}
          </button>
        </form>
      </section>
      <UnsavedChangesDialog blocker={blocker} />
    </div>
  );
}

function TermEditor({ term, onReload }: { term: AdminTerm; onReload: () => void }) {
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<TermAction | 'delete' | null>(null);
  const form = useForm<TermForm>({
    resolver: zodResolver(termFormSchema),
    defaultValues: termToForm(term),
  });
  const blocker = useUnsavedChanges(form.formState.isDirty);

  useEffect(() => {
    form.reset(termToForm(term));
  }, [term, form]);

  const save = useAdminMutation<TermForm, AdminTerm>({
    request: (values, { idempotencyKey }) =>
      updateTerm(term.id, term.version, formToInput(values), idempotencyKey),
    invalidate: [termKeys.list, termKeys.detail(term.id)],
  });
  const action = useAdminMutation<{ action: TermAction; motivo: string }, AdminTerm>({
    request: (variables, { idempotencyKey }) =>
      runTermAction(term.id, variables.action, term.version, variables.motivo, idempotencyKey),
    invalidate: [termKeys.list, termKeys.detail(term.id)],
  });
  const remove = useAdminMutation<void, void>({
    request: (_, { idempotencyKey }) => deleteTerm(term.id, term.version, idempotencyKey),
    invalidate: [termKeys.list],
    onSuccess: () => void navigate('/diccionario', { replace: true }),
  });

  const general = useServerFormErrors(form.setError, save.description, TERM_FIELDS);
  const available = actionsFor(term);
  const conflict = save.conflict || action.conflict || remove.conflict;
  const selected = dialog && dialog !== 'delete' ? dialog : null;

  return (
    <div className="stack">
      <PageHeader
        title={term.nombre}
        description={term.categoria}
        actions={<TermStatusBadge estado={term.estado} />}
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
      {term.tieneCambiosSinPublicar ? (
        <Notice tone="warning" title="Cambios sin publicar">
          Hay correcciones guardadas que aún no se aplican a quienes ya tienen el término.
          Publícalas para que lleguen a todos.
        </Notice>
      ) : null}
      <section aria-labelledby="datos-termino" className="panel">
        <h2 id="datos-termino">Datos del término</h2>
        {general ? <ErrorNotice error={general} /> : null}
        <form noValidate onSubmit={form.handleSubmit((values) => save.mutate(values))}>
          <TermFields form={form} />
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
      <section aria-labelledby="estado-termino" className="panel">
        <h2 id="estado-termino">Publicación y estado</h2>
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
              {item === 'publish' && term.estado === 'PUBLICADO'
                ? 'Publicar correcciones'
                : actionCopy[item].button}
            </button>
          ))}
          {term.estado === 'BORRADOR' ? (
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
          Eliminar solo procede para borradores nunca desbloqueados; el servidor rechaza el resto y
          explica el motivo. Versión del recurso: {term.version}.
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
          description="Se elimina el término. Esta acción no se puede deshacer."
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

export function NewTermPage() {
  return <NewTerm />;
}

export function TermEditorPage() {
  const { termId = '' } = useParams();
  const query = useAdminResource<AdminTerm>(
    termKeys.detail(termId),
    `/admin/terms/${encodeURIComponent(termId)}`,
  );

  return (
    <ResourceState
      isPending={query.isPending}
      error={query.error}
      onRetry={() => void query.refetch()}
      loadingLabel="Cargando término"
    >
      {query.data ? (
        <TermEditor term={query.data.data} onReload={() => void query.refetch()} />
      ) : null}
    </ResourceState>
  );
}
