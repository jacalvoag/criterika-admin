import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useFieldArray, useForm, useWatch, type UseFormReturn } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { formatInstant } from '@/shared/api/format';
import { useAdminResource } from '@/shared/api/queries';
import { useAdminMutation } from '@/shared/api/use-admin-mutation';
import { useArrayFocus } from '@/shared/forms/use-array-focus';
import { StatusMessage } from '@/shared/ui/StatusMessage';
import type { ServerFieldMap } from '@/shared/forms/server-paths';
import { useServerFormErrors } from '@/shared/forms/use-server-form-errors';
import { useUnsavedChanges } from '@/shared/forms/use-unsaved-changes';
import { MarkdownPreview } from '@/shared/markdown/MarkdownPreview';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { ConflictNotice } from '@/shared/ui/ConflictNotice';
import { ErrorNotice } from '@/shared/ui/ErrorNotice';
import { Notice } from '@/shared/ui/Notice';
import { PageHeader } from '@/shared/ui/PageHeader';
import { ResourceState } from '@/shared/ui/ResourceState';
import { SelectField } from '@/shared/ui/SelectField';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { TextAreaField } from '@/shared/ui/TextAreaField';
import { TextField } from '@/shared/ui/TextField';
import { UnsavedChangesDialog } from '@/shared/ui/UnsavedChangesDialog';
import {
  createLegalDraft,
  legalKeys,
  publishLegalDocument,
  replaceLegalDraft,
  type LegalDocument,
} from './api';
import {
  changeLabels,
  documentToForm,
  emptyLegalForm,
  formToInput,
  legalFormSchema,
  typeLabels,
  type LegalForm,
} from './legal-form';

const LEGAL_FIELDS: ServerFieldMap = [
  'tipo',
  'version',
  'tipoCambio',
  'contenidoMarkdown',
  { server: 'finalidades', form: 'finalidades.root' },
  { server: 'finalidades.*.id', form: 'finalidades.*.purposeId' },
  { server: 'finalidades.*.descripcion', form: 'finalidades.*.descripcion' },
];

const typeOptions = (Object.keys(typeLabels) as LegalDocument['tipo'][]).map((value) => ({
  value,
  label: typeLabels[value],
}));

const changeOptions = (Object.keys(changeLabels) as LegalDocument['tipoCambio'][]).map((value) => ({
  value,
  label: changeLabels[value],
}));

function LegalFields({ form }: { form: UseFormReturn<LegalForm> }) {
  const purposes = useFieldArray({ control: form.control, name: 'finalidades', keyName: 'key' });
  const arrayFocus = useArrayFocus({
    removed: (position, remaining) => `Finalidad ${position} eliminada. Quedan ${remaining}.`,
    added: (total) => `Finalidad agregada. Ahora hay ${total}.`,
  });
  const { setListElement, setAddElement, message: statusText, removed, added } = arrayFocus;
  const content = useWatch({ control: form.control, name: 'contenidoMarkdown' });
  const change = useWatch({ control: form.control, name: 'tipoCambio' });
  const errors = form.formState.errors;

  return (
    <>
      <SelectField
        label="Documento"
        options={typeOptions}
        error={errors.tipo?.message}
        {...form.register('tipo')}
      />
      <TextField
        label="Versión"
        hint="Identificador de la versión, por ejemplo 2026-12."
        error={errors.version?.message}
        {...form.register('version')}
      />
      <SelectField
        label="Tipo de cambio"
        options={changeOptions}
        error={errors.tipoCambio?.message}
        {...form.register('tipoCambio')}
      />
      {change === 'NUEVA_FINALIDAD' ? (
        <Notice tone="warning" title="Nueva aceptación">
          Una nueva finalidad exige nueva aceptación. El servidor determina la política al publicar;
          este panel no la modifica.
        </Notice>
      ) : null}
      <TextAreaField
        label="Contenido (Markdown)"
        hint="Mínimo 50 caracteres. La vista previa no ejecuta HTML ni enlaces inseguros."
        rows={16}
        error={errors.contenidoMarkdown?.message}
        {...form.register('contenidoMarkdown')}
      />
      <fieldset
        ref={setListElement}
        className="fieldset"
        aria-describedby={
          (errors.finalidades?.message ?? errors.finalidades?.root?.message)
            ? 'finalidades-hint finalidades-error'
            : 'finalidades-hint'
        }
      >
        <legend>Finalidades del tratamiento</legend>
        <p id="finalidades-hint" className="field__hint">
          Solo finalidades necesarias para operar la aplicación; no se admiten fines publicitarios
          ni tratamientos secundarios.
        </p>
        <StatusMessage message={statusText} />
        {purposes.fields.map((field, index) => (
          <div key={field.key} className="row" data-array-row>
            <TextField
              label={`Identificador de la finalidad ${index + 1}`}
              error={errors.finalidades?.[index]?.purposeId?.message}
              {...form.register(`finalidades.${index}.purposeId`)}
            />
            <TextAreaField
              label={`Descripción de la finalidad ${index + 1}`}
              error={errors.finalidades?.[index]?.descripcion?.message}
              {...form.register(`finalidades.${index}.descripcion`)}
            />
            <button
              type="button"
              className="button button--secondary"
              onClick={() => {
                removed(index, purposes.fields.length - 1);
                purposes.remove(index);
              }}
            >
              Quitar finalidad {index + 1}
            </button>
          </div>
        ))}
        {(errors.finalidades?.message ?? errors.finalidades?.root?.message) ? (
          <span id="finalidades-error" className="field__error">
            {errors.finalidades?.message ?? errors.finalidades?.root?.message}
          </span>
        ) : null}
        <button
          ref={setAddElement}
          type="button"
          className="button button--secondary"
          disabled={purposes.fields.length >= 30}
          onClick={() => {
            added(purposes.fields.length + 1);
            purposes.append({ purposeId: '', descripcion: '' });
          }}
        >
          Agregar finalidad
        </button>
      </fieldset>
      <section aria-labelledby="vista-previa" className="panel">
        <h3 id="vista-previa">Vista previa</h3>
        <MarkdownPreview source={content} />
      </section>
    </>
  );
}

function NewLegalDocument() {
  const navigate = useNavigate();
  const form = useForm<LegalForm>({
    resolver: zodResolver(legalFormSchema),
    defaultValues: emptyLegalForm(),
  });
  const create = useAdminMutation<LegalForm, LegalDocument>({
    request: (values, { idempotencyKey }) => createLegalDraft(formToInput(values), idempotencyKey),
    invalidate: [legalKeys.list],
  });
  const createdId = create.data?.id ?? null;
  const blocker = useUnsavedChanges(form.formState.isDirty && createdId === null);

  useEffect(() => {
    if (createdId) void navigate(`/documentos-legales/${createdId}`, { replace: true });
  }, [createdId, navigate]);

  const general = useServerFormErrors(form.setError, create.description, LEGAL_FIELDS);

  return (
    <div className="stack">
      <PageHeader
        title="Nueva versión legal"
        description="Se guarda como borrador. La publicación es una acción explícita aparte."
      />
      <section aria-labelledby="datos-legal" className="panel">
        <h2 id="datos-legal">Datos del documento</h2>
        {general ? <ErrorNotice error={general} /> : null}
        <form noValidate onSubmit={form.handleSubmit((values) => create.mutate(values))}>
          <LegalFields form={form} />
          <button type="submit" className="button" disabled={create.isPending}>
            {create.isPending ? 'Guardando…' : 'Guardar borrador'}
          </button>
        </form>
      </section>
      <UnsavedChangesDialog blocker={blocker} />
    </div>
  );
}

function PublishedDocument({ document }: { document: LegalDocument }) {
  return (
    <div className="stack">
      <PageHeader
        title={`${typeLabels[document.tipo]} ${document.version}`}
        description="Versión publicada: solo lectura. Para cambiarla, crea una nueva versión."
        actions={<StatusBadge label="Publicado" tone="success" />}
      />
      <p>
        <Link to="/documentos-legales">Volver a los documentos</Link>
      </p>
      <section aria-labelledby="meta-legal" className="panel">
        <h2 id="meta-legal">Metadatos</h2>
        <dl className="dl">
          <dt>Tipo de cambio</dt>
          <dd>{changeLabels[document.tipoCambio]}</dd>
          <dt>Publicado</dt>
          <dd>{document.publicadoEn ? formatInstant(document.publicadoEn) : 'Sin publicar'}</dd>
          <dt>Huella SHA-256</dt>
          <dd>{document.sha256 ?? 'No disponible'}</dd>
          <dt>Finalidades</dt>
          <dd>
            {document.finalidades.length === 0
              ? 'Ninguna'
              : document.finalidades.map((purpose) => purpose.id).join(', ')}
          </dd>
        </dl>
      </section>
      <section aria-labelledby="contenido-legal" className="panel">
        <h2 id="contenido-legal">Contenido</h2>
        <MarkdownPreview source={document.contenidoMarkdown} />
      </section>
    </div>
  );
}

function DraftEditor({ document, onReload }: { document: LegalDocument; onReload: () => void }) {
  const [publishing, setPublishing] = useState(false);
  const form = useForm<LegalForm>({
    resolver: zodResolver(legalFormSchema),
    defaultValues: documentToForm(document),
  });
  const blocker = useUnsavedChanges(form.formState.isDirty);

  useEffect(() => {
    form.reset(documentToForm(document));
  }, [document, form]);

  const save = useAdminMutation<LegalForm, LegalDocument>({
    request: (values, { idempotencyKey }) =>
      replaceLegalDraft(document.id, document.versionRecurso, formToInput(values), idempotencyKey),
    invalidate: [legalKeys.list, legalKeys.detail(document.id)],
  });
  const publish = useAdminMutation<string, LegalDocument>({
    request: (motivo, { idempotencyKey }) =>
      publishLegalDocument(document.id, document.versionRecurso, motivo, idempotencyKey),
    invalidate: [legalKeys.list, legalKeys.detail(document.id)],
  });
  const general = useServerFormErrors(form.setError, save.description, LEGAL_FIELDS);
  const conflict = save.conflict || publish.conflict;

  return (
    <div className="stack">
      <PageHeader
        title={`${typeLabels[document.tipo]} ${document.version}`}
        description="Borrador editable."
        actions={<StatusBadge label="Borrador" tone="warning" />}
      />
      <p>
        <Link to="/documentos-legales">Volver a los documentos</Link>
      </p>
      {conflict ? (
        <ConflictNotice
          onReload={() => {
            save.reset();
            publish.reset();
            onReload();
          }}
        />
      ) : null}
      <section aria-labelledby="datos-legal" className="panel">
        <h2 id="datos-legal">Datos del documento</h2>
        {general ? <ErrorNotice error={general} /> : null}
        <form noValidate onSubmit={form.handleSubmit((values) => save.mutate(values))}>
          <LegalFields form={form} />
          <button
            type="submit"
            className="button"
            disabled={save.isPending || !form.formState.isDirty}
          >
            {save.isPending ? 'Guardando…' : 'Guardar borrador'}
          </button>
          {save.isSuccess && !form.formState.isDirty ? (
            <p role="status" className="field__hint">
              Borrador guardado.
            </p>
          ) : null}
        </form>
      </section>
      <section aria-labelledby="publicar-legal" className="panel">
        <h2 id="publicar-legal">Publicación</h2>
        {publish.description && !publish.conflict ? (
          <ErrorNotice error={publish.description} />
        ) : null}
        <p className="field__hint">
          Publicar sustituye la versión vigente y conserva las anteriores. Requiere confirmar tu
          identidad de nuevo. El servidor decide si se exige nueva aceptación.
        </p>
        <button
          type="button"
          className="button"
          disabled={form.formState.isDirty}
          onClick={() => {
            publish.reset();
            setPublishing(true);
          }}
        >
          Publicar versión
        </button>
        {form.formState.isDirty ? (
          <p className="field__hint">Guarda o descarta los cambios antes de publicar.</p>
        ) : null}
      </section>
      {publishing ? (
        <ConfirmDialog
          title="Publicar versión legal"
          description="Esta versión pasará a ser la vigente. Revisa el contenido y las finalidades antes de continuar."
          confirmLabel="Publicar"
          requireReason
          onConfirm={(motivo) => publish.mutateAsync(motivo)}
          onClose={() => setPublishing(false)}
        />
      ) : null}
      <UnsavedChangesDialog blocker={blocker} />
    </div>
  );
}

export function NewLegalDocumentPage() {
  return <NewLegalDocument />;
}

export function LegalDocumentEditorPage() {
  const { documentVersionId = '' } = useParams();
  const query = useAdminResource<LegalDocument>(
    legalKeys.detail(documentVersionId),
    `/admin/legal/documents/${encodeURIComponent(documentVersionId)}`,
  );

  return (
    <ResourceState
      isPending={query.isPending}
      error={query.error}
      onRetry={() => void query.refetch()}
      loadingLabel="Cargando documento"
    >
      {query.data ? (
        query.data.data.publicadoEn ? (
          <PublishedDocument document={query.data.data} />
        ) : (
          <DraftEditor document={query.data.data} onReload={() => void query.refetch()} />
        )
      ) : null}
    </ResourceState>
  );
}
