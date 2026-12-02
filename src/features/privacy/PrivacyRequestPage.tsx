import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useFieldArray, useForm } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { useReauth } from '@/features/auth/reauth';
import { useAdminResource } from '@/shared/api/queries';
import { useAdminMutation } from '@/shared/api/use-admin-mutation';
import { formatInstant } from '@/shared/api/format';
import { useArrayFocus } from '@/shared/forms/use-array-focus';
import { StatusMessage } from '@/shared/ui/StatusMessage';
import { useServerFormErrors } from '@/shared/forms/use-server-form-errors';
import { describeError } from '@/shared/http/describe-error';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { ConflictNotice } from '@/shared/ui/ConflictNotice';
import { ErrorNotice } from '@/shared/ui/ErrorNotice';
import { Notice } from '@/shared/ui/Notice';
import { PageHeader } from '@/shared/ui/PageHeader';
import { ResourceState } from '@/shared/ui/ResourceState';
import { SelectField } from '@/shared/ui/SelectField';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { Tabs } from '@/shared/ui/Tabs';
import { TextAreaField } from '@/shared/ui/TextAreaField';
import { TextField } from '@/shared/ui/TextField';
import {
  downloadExport,
  executeRequest,
  privacyKeys,
  registerExtension,
  registerIdentityCheck,
  resolveRequest,
  sendPrivacyMessage,
  type AdminPrivacyRequest,
} from './api';
import {
  EXTENSION_SERVER_FIELDS,
  IDENTITY_SERVER_FIELDS,
  MESSAGE_SERVER_FIELDS,
  RESOLUTION_SERVER_FIELDS,
  extensionSchema,
  identitySchema,
  messageSchema,
  resolutionSchema,
  toExtensionInput,
  toIdentityInput,
  toResolutionInput,
  type ExtensionForm,
  type IdentityForm,
  type MessageForm,
  type ResolutionForm,
} from './privacy-form';
import { PrivacyStateBadge, typeLabels } from './privacy-labels';

type Request = AdminPrivacyRequest;

const identityOptions = [
  { value: 'VERIFICADA', label: 'Identidad acreditada' },
  { value: 'REQUIERE_EVIDENCIA', label: 'Requiere más evidencia' },
  { value: 'NO_ACREDITADA', label: 'No acreditada' },
];

const phaseOptions = [
  { value: 'RESPUESTA', label: 'Plazo de respuesta' },
  { value: 'EJECUCION', label: 'Plazo de ejecución' },
];

const resultOptions = [
  { value: 'PROCEDENTE', label: 'Procedente' },
  { value: 'PARCIAL', label: 'Parcialmente procedente' },
  { value: 'IMPROCEDENTE', label: 'Improcedente' },
];

const fieldOptions = [
  { value: 'NOMBRE', label: 'Nombre' },
  { value: 'APELLIDOS', label: 'Apellidos' },
  { value: 'FECHA_NACIMIENTO', label: 'Fecha de nacimiento' },
  { value: 'CORREO', label: 'Correo' },
];

const stepLabels: Record<string, string> = {
  DATOS_OPERATIVOS: 'Datos operativos',
  ARCHIVOS: 'Archivos',
  TERCEROS: 'Terceros',
  RESPALDOS: 'Respaldos',
  BLOQUEO_JUSTIFICADO: 'Bloqueo justificado',
};

const executionLabels: Record<string, string> = {
  PENDIENTE: 'Pendiente',
  EN_PROCESO: 'En proceso',
  COMPLETADA: 'Completada',
  ERROR: 'Con error',
};

const noticeStateLabels: Record<string, string> = {
  PENDIENTE: 'Pendiente de envío',
  ENVIADO: 'Aceptado por el servidor de correo',
  ERROR: 'Con error',
};

const noticeTypeLabels: Record<string, string> = {
  MENSAJE: 'Mensaje',
  AMPLIACION: 'Ampliación',
  RESOLUCION: 'Resolución',
};

function useRequestMutation<TVars>(
  item: Request,
  request: (variables: TVars, key: string) => Promise<unknown>,
  onDone?: () => void,
) {
  return useAdminMutation<TVars, unknown>({
    request: (variables, { idempotencyKey }) => request(variables, idempotencyKey),
    invalidate: [privacyKeys.detail(item.id), privacyKeys.list],
    onSuccess: onDone,
  });
}

function Feedback({
  mutation,
  onReload,
  general,
}: {
  mutation: { conflict: boolean; reset: () => void };
  onReload: () => void;
  general: ReturnType<typeof useServerFormErrors>;
}) {
  if (mutation.conflict) {
    return (
      <ConflictNotice
        onReload={() => {
          mutation.reset();
          onReload();
        }}
      />
    );
  }
  return general ? <ErrorNotice error={general} /> : null;
}

function FileTab({ item }: { item: Request }) {
  return (
    <section aria-labelledby="expediente" className="panel">
      <h2 id="expediente">Expediente</h2>
      <dl className="dl">
        <dt>Folio</dt>
        <dd>{item.folio}</dd>
        <dt>Tipo</dt>
        <dd>{typeLabels[item.tipo]}</dd>
        <dt>Alcance</dt>
        <dd>{item.alcance === 'TODOS_MIS_DATOS' ? 'Todos los datos' : 'Datos específicos'}</dd>
        <dt>Solicitante</dt>
        <dd>{item.nombreSolicitante}</dd>
        <dt>Correo de notificaciones</dt>
        <dd>{item.correoNotificaciones}</dd>
        <dt>Cuenta vinculada</dt>
        <dd>{item.usuarioId ? 'Sí' : 'Sin cuenta vinculada'}</dd>
        <dt>Recibida</dt>
        <dd>{formatInstant(item.creadaEn)}</dd>
        <dt>Límite de respuesta</dt>
        <dd>{formatInstant(item.limiteRespuestaEn)}</dd>
        <dt>Límite de ejecución</dt>
        <dd>{item.limiteEjecucionEn ? formatInstant(item.limiteEjecucionEn) : 'Sin definir'}</dd>
        <dt>Descripción</dt>
        <dd>{item.descripcion}</dd>
        <dt>Evidencias adjuntas</dt>
        <dd>{item.evidenciasMediaIds.length}</dd>
        <dt>Finalidades solicitadas</dt>
        <dd>
          {item.finalidadesSolicitadasIds.length === 0
            ? 'Ninguna'
            : item.finalidadesSolicitadasIds.join(', ')}
        </dd>
      </dl>
      {item.rectificacionesSolicitadas.length > 0 ? (
        <>
          <h3>Rectificaciones solicitadas</h3>
          <ul>
            {item.rectificacionesSolicitadas.map((correction) => (
              <li key={`${correction.campo}-${correction.valor}`}>
                {fieldOptions.find((option) => option.value === correction.campo)?.label}:{' '}
                {correction.valor}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
}

function IdentityTab({ item, onReload }: { item: Request; onReload: () => void }) {
  const form = useForm<IdentityForm>({
    resolver: zodResolver(identitySchema),
    defaultValues: { resultado: 'VERIFICADA', motivo: '', evidencias: '' },
  });
  const mutation = useRequestMutation<IdentityForm>(
    item,
    (values, key) => registerIdentityCheck(item.id, item.version, toIdentityInput(values), key),
    () => form.reset(),
  );
  const general = useServerFormErrors(form.setError, mutation.description, IDENTITY_SERVER_FIELDS);
  return (
    <section aria-labelledby="identidad" className="panel">
      <h2 id="identidad">Identidad y representación</h2>
      <p>
        Estado actual:{' '}
        <StatusBadge
          label={item.identidadVerificada ? 'Acreditada' : 'Sin acreditar'}
          tone={item.identidadVerificada ? 'success' : 'warning'}
        />
      </p>
      <Feedback mutation={mutation} onReload={onReload} general={general} />
      <form noValidate onSubmit={form.handleSubmit((values) => mutation.mutate(values))}>
        <SelectField
          label="Resultado de la verificación"
          options={identityOptions}
          error={form.formState.errors.resultado?.message}
          {...form.register('resultado')}
        />
        <TextAreaField
          label="Motivo de la verificación"
          hint="Entre 10 y 500 caracteres. No copies documentos ni datos del titular."
          error={form.formState.errors.motivo?.message}
          {...form.register('motivo')}
        />
        <TextAreaField
          label="Evidencias revisadas"
          hint="Un identificador de archivo por línea, máximo 5. Opcional."
          error={form.formState.errors.evidencias?.message}
          {...form.register('evidencias')}
        />
        <button type="submit" className="button" disabled={mutation.isPending}>
          {mutation.isPending ? 'Registrando…' : 'Registrar verificación'}
        </button>
      </form>
    </section>
  );
}

function MessagesTab({ item, onReload }: { item: Request; onReload: () => void }) {
  const form = useForm<MessageForm>({
    resolver: zodResolver(messageSchema),
    defaultValues: { mensaje: '' },
  });
  const mutation = useRequestMutation<MessageForm>(
    item,
    (values, key) => sendPrivacyMessage(item.id, item.version, values.mensaje, key),
    () => form.reset(),
  );
  const general = useServerFormErrors(form.setError, mutation.description, MESSAGE_SERVER_FIELDS);
  return (
    <section aria-labelledby="mensajes" className="panel">
      <h2 id="mensajes">Mensajes al titular</h2>
      {item.mensajes.length === 0 ? (
        <p>Aún no se han enviado mensajes.</p>
      ) : (
        <ol className="timeline">
          {item.mensajes.map((message) => (
            <li key={message.id}>
              <strong>{formatInstant(message.creadoEn)}</strong>
              <p>{message.mensaje}</p>
            </li>
          ))}
        </ol>
      )}
      <Feedback mutation={mutation} onReload={onReload} general={general} />
      <form noValidate onSubmit={form.handleSubmit((values) => mutation.mutate(values))}>
        <TextAreaField
          label="Mensaje"
          hint="Se envía por correo al titular. No incluyas datos que no deban salir del panel."
          error={form.formState.errors.mensaje?.message}
          {...form.register('mensaje')}
        />
        <button type="submit" className="button" disabled={mutation.isPending}>
          {mutation.isPending ? 'Enviando…' : 'Enviar mensaje'}
        </button>
      </form>
    </section>
  );
}

function ExtensionsTab({ item, onReload }: { item: Request; onReload: () => void }) {
  const form = useForm<ExtensionForm>({
    resolver: zodResolver(extensionSchema),
    defaultValues: { fase: 'RESPUESTA', motivo: '' },
  });
  const mutation = useRequestMutation<ExtensionForm>(
    item,
    (values, key) => registerExtension(item.id, item.version, toExtensionInput(values), key),
    () => form.reset(),
  );
  const general = useServerFormErrors(form.setError, mutation.description, EXTENSION_SERVER_FIELDS);
  const [reviewing, setReviewing] = useState<ExtensionForm | null>(null);
  return (
    <section aria-labelledby="ampliaciones" className="panel">
      <h2 id="ampliaciones">Ampliaciones de plazo</h2>
      <p className="field__hint">
        Solo se admite una ampliación por fase. El servidor rechaza una segunda ampliación o una
        fuera de plazo.
      </p>
      <Feedback mutation={mutation} onReload={onReload} general={general} />
      <form noValidate onSubmit={form.handleSubmit((values) => setReviewing(values))}>
        <SelectField
          label="Fase a ampliar"
          options={phaseOptions}
          error={form.formState.errors.fase?.message}
          {...form.register('fase')}
        />
        <TextAreaField
          label="Motivo de la ampliación"
          hint="Entre 10 y 500 caracteres."
          error={form.formState.errors.motivo?.message}
          {...form.register('motivo')}
        />
        <button type="submit" className="button" disabled={mutation.isPending}>
          {mutation.isPending ? 'Registrando…' : 'Revisar ampliación'}
        </button>
      </form>
      {reviewing ? (
        <ConfirmDialog
          title="Revisar la ampliación de plazo"
          description="Solo se admite una ampliación por fase y se notifica al titular. Comprueba los datos antes de registrarla."
          confirmLabel="Registrar ampliación"
          summary={[
            { label: 'Folio', value: item.folio },
            {
              label: 'Fase',
              value: phaseOptions.find((option) => option.value === reviewing.fase)?.label ?? '',
            },
            { label: 'Motivo', value: reviewing.motivo.trim() },
          ]}
          onConfirm={() => mutation.mutateAsync(reviewing).catch(() => undefined)}
          onClose={() => setReviewing(null)}
        />
      ) : null}
    </section>
  );
}

function resolutionSummary(folio: string, values: ResolutionForm) {
  const purposes = values.finalidades
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const retained = values.datosConservados
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  return [
    { label: 'Folio', value: folio },
    {
      label: 'Resultado',
      value: resultOptions.find((option) => option.value === values.resultado)?.label ?? '',
    },
    { label: 'Motivo', value: values.motivo.trim() },
    { label: 'Fundamento', value: values.fundamento.trim() },
    {
      label: 'Rectificaciones aprobadas',
      value:
        values.rectificaciones.length === 0
          ? 'Ninguna'
          : values.rectificaciones
              .map(
                (item) =>
                  `${fieldOptions.find((option) => option.value === item.campo)?.label ?? item.campo}: ${item.valor.trim()}`,
              )
              .join('; '),
    },
    {
      label: 'Finalidades afectadas',
      value: purposes.length === 0 ? 'Ninguna' : purposes.join('; '),
    },
    {
      label: 'Bloqueo hasta',
      value: values.bloqueoHasta
        ? formatInstant(new Date(values.bloqueoHasta).toISOString())
        : 'Sin bloqueo',
    },
    { label: 'Datos conservados', value: retained.length === 0 ? 'Ninguno' : retained.join('; ') },
  ];
}

function ResolutionTab({ item, onReload }: { item: Request; onReload: () => void }) {
  const form = useForm<ResolutionForm>({
    resolver: zodResolver(resolutionSchema),
    defaultValues: {
      resultado: 'PROCEDENTE',
      motivo: '',
      fundamento: '',
      rectificaciones: [],
      finalidades: '',
      bloqueoHasta: '',
      datosConservados: '',
    },
  });
  const corrections = useFieldArray({ control: form.control, name: 'rectificaciones' });
  const arrayFocus = useArrayFocus({
    removed: (position, remaining) => `Rectificación ${position} eliminada. Quedan ${remaining}.`,
    added: (total) => `Rectificación agregada. Ahora hay ${total}.`,
  });
  const { setListElement, setAddElement, message: statusText, removed, added } = arrayFocus;
  const mutation = useRequestMutation<ResolutionForm>(item, (values, key) =>
    resolveRequest(item.id, item.version, toResolutionInput(values), key),
  );
  const general = useServerFormErrors(
    form.setError,
    mutation.description,
    RESOLUTION_SERVER_FIELDS,
  );
  const resolution = item.resolucion;
  const [reviewing, setReviewing] = useState<ResolutionForm | null>(null);
  const correctionsMessage =
    form.formState.errors.rectificaciones?.message ??
    form.formState.errors.rectificaciones?.root?.message;

  if (resolution) {
    return (
      <section aria-labelledby="resolucion" className="panel">
        <h2 id="resolucion">Resolución</h2>
        <dl className="dl">
          <dt>Resultado</dt>
          <dd>{resultOptions.find((option) => option.value === resolution.resultado)?.label}</dd>
          <dt>Motivo</dt>
          <dd>{resolution.motivo}</dd>
          <dt>Fundamento</dt>
          <dd>{resolution.fundamento}</dd>
          <dt>Bloqueo hasta</dt>
          <dd>
            {resolution.bloqueoHasta ? formatInstant(resolution.bloqueoHasta) : 'Sin bloqueo'}
          </dd>
          <dt>Datos conservados</dt>
          <dd>
            {resolution.datosConservados.length === 0
              ? 'Ninguno'
              : resolution.datosConservados.join('; ')}
          </dd>
        </dl>
      </section>
    );
  }

  if (item.estado !== 'EN_REVISION') {
    return (
      <section aria-labelledby="resolucion" className="panel">
        <h2 id="resolucion">Resolución</h2>
        <Notice tone="warning" title="Aún no se puede resolver">
          La solicitud debe estar en revisión, con la identidad acreditada, para registrar una
          resolución.
        </Notice>
      </section>
    );
  }

  return (
    <section aria-labelledby="resolucion" className="panel">
      <h2 id="resolucion">Registrar resolución</h2>
      <p className="field__hint">
        Requiere confirmar tu identidad de nuevo. La resolución se notifica al titular.
      </p>
      <Feedback mutation={mutation} onReload={onReload} general={general} />
      <form noValidate onSubmit={form.handleSubmit((values) => setReviewing(values))}>
        <SelectField
          label="Resultado"
          options={resultOptions}
          error={form.formState.errors.resultado?.message}
          {...form.register('resultado')}
        />
        <TextAreaField
          label="Motivo de la resolución"
          error={form.formState.errors.motivo?.message}
          {...form.register('motivo')}
        />
        <TextAreaField
          label="Fundamento"
          error={form.formState.errors.fundamento?.message}
          {...form.register('fundamento')}
        />
        <fieldset
          ref={setListElement}
          className="fieldset"
          aria-describedby={correctionsMessage ? 'rectificaciones-error' : undefined}
        >
          <legend>Rectificaciones aprobadas</legend>
          <StatusMessage message={statusText} />
          {corrections.fields.map((field, index) => (
            <div key={field.id} className="row" data-array-row>
              <SelectField
                label={`Campo de la rectificación ${index + 1}`}
                options={fieldOptions}
                error={form.formState.errors.rectificaciones?.[index]?.campo?.message}
                {...form.register(`rectificaciones.${index}.campo`)}
              />
              <TextField
                label={`Valor de la rectificación ${index + 1}`}
                error={form.formState.errors.rectificaciones?.[index]?.valor?.message}
                {...form.register(`rectificaciones.${index}.valor`)}
              />
              <button
                type="button"
                className="button button--secondary"
                onClick={() => {
                  removed(index, corrections.fields.length - 1);
                  corrections.remove(index);
                }}
              >
                Quitar rectificación {index + 1}
              </button>
            </div>
          ))}
          {correctionsMessage ? (
            <span id="rectificaciones-error" className="field__error">
              {correctionsMessage}
            </span>
          ) : null}
          <button
            ref={setAddElement}
            type="button"
            className="button button--secondary"
            disabled={corrections.fields.length >= 4}
            onClick={() => {
              added(corrections.fields.length + 1);
              corrections.append({ campo: 'NOMBRE', valor: '' });
            }}
          >
            Agregar rectificación
          </button>
        </fieldset>
        <TextAreaField
          label="Finalidades afectadas"
          hint="Un identificador de finalidad por línea, máximo 30."
          error={form.formState.errors.finalidades?.message}
          {...form.register('finalidades')}
        />
        <TextField
          label="Bloqueo hasta"
          type="datetime-local"
          hint="Opcional. Solo si se conservan datos con bloqueo justificado."
          error={form.formState.errors.bloqueoHasta?.message}
          {...form.register('bloqueoHasta')}
        />
        <TextAreaField
          label="Datos conservados"
          hint="Una descripción por línea, máximo 30. No pegues los datos."
          error={form.formState.errors.datosConservados?.message}
          {...form.register('datosConservados')}
        />
        <button type="submit" className="button" disabled={mutation.isPending}>
          {mutation.isPending ? 'Registrando…' : 'Revisar resolución'}
        </button>
      </form>
      {reviewing ? (
        <ConfirmDialog
          title="Revisar la resolución"
          description="La resolución se notifica al titular y no se puede editar después. Comprueba los datos antes de registrarla."
          confirmLabel="Registrar resolución"
          summary={resolutionSummary(item.folio, reviewing)}
          onConfirm={() => mutation.mutateAsync(reviewing).catch(() => undefined)}
          onClose={() => setReviewing(null)}
        />
      ) : null}
    </section>
  );
}

function ExecutionTab({ item, onReload }: { item: Request; onReload: () => void }) {
  const [open, setOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const mutation = useRequestMutation<string>(item, async (reason, key) => {
    const result = await executeRequest(item.id, item.version, reason, key);
    setFeedback(
      result.accepted
        ? 'Ejecución aceptada. Los pasos pendientes aparecen en la lista «Pasos pendientes» y avanzan fuera del panel.'
        : 'Solicitud improcedente cerrada sin ejecución.',
    );
    return result;
  });
  const canExecute = item.estado === 'RESUELTA' && item.resolucion !== null;
  return (
    <section aria-labelledby="ejecucion" className="panel">
      <h2 id="ejecucion">Ejecución y pasos</h2>
      {item.ejecuciones.length === 0 ? (
        <p>Sin ejecuciones registradas.</p>
      ) : (
        item.ejecuciones.map((execution) => (
          <div key={execution.id} className="panel">
            <p>
              <StatusBadge
                label={executionLabels[execution.estado] ?? execution.estado}
                tone={
                  execution.estado === 'COMPLETADA'
                    ? 'success'
                    : execution.estado === 'ERROR'
                      ? 'danger'
                      : 'warning'
                }
              />{' '}
              Iniciada {formatInstant(execution.iniciadaEn)}
              {execution.completadaEn
                ? `; completada ${formatInstant(execution.completadaEn)}`
                : ''}
            </p>
            {execution.codigoError ? <p>Código de error: {execution.codigoError}</p> : null}
            {execution.pasosPendientes.length > 0 ? (
              <>
                <p>Pasos pendientes:</p>
                <ul>
                  {execution.pasosPendientes.map((step) => (
                    <li key={step}>{stepLabels[step] ?? step}</li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>
        ))
      )}
      {item.estado === 'EN_EJECUCION' ? (
        <Notice tone="warning" title="Pendiente de confirmación externa">
          La confirmación del titular ocurre fuera del panel. Esta vista no marca pasos como
          completados.
        </Notice>
      ) : null}
      {feedback ? (
        <Notice tone="success" title="Registrado">
          {feedback}
        </Notice>
      ) : null}
      {mutation.conflict ? (
        <ConflictNotice
          onReload={() => {
            mutation.reset();
            onReload();
          }}
        />
      ) : null}
      {canExecute ? (
        <button type="button" className="button" onClick={() => setOpen(true)}>
          Ejecutar resolución
        </button>
      ) : (
        <p className="field__hint">
          La ejecución se habilita cuando la solicitud tiene una resolución registrada.
        </p>
      )}
      {open ? (
        <ConfirmDialog
          title="Ejecutar resolución"
          description="Se iniciará la ejecución sobre datos operativos, archivos, terceros y respaldos según la resolución. Puede requerir confirmar tu identidad."
          confirmLabel="Ejecutar"
          requireReason
          tone="danger"
          onConfirm={(reason) => mutation.mutateAsync(reason)}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </section>
  );
}

function NoticesTab({ item }: { item: Request }) {
  return (
    <section aria-labelledby="avisos" className="panel">
      <h2 id="avisos">Avisos al titular</h2>
      <p className="field__hint">
        Aceptado por el servidor de correo no significa recibido ni leído por el titular.
      </p>
      {item.avisos.length === 0 ? (
        <p>Sin avisos registrados.</p>
      ) : (
        <ul>
          {item.avisos.map((notice) => (
            <li key={notice.id}>
              {noticeTypeLabels[notice.tipo]}:{' '}
              <StatusBadge
                label={noticeStateLabels[notice.estado] ?? notice.estado}
                tone={
                  notice.estado === 'ENVIADO'
                    ? 'success'
                    : notice.estado === 'ERROR'
                      ? 'danger'
                      : 'warning'
                }
              />{' '}
              ({notice.intentos} intentos; creado {formatInstant(notice.creadoEn)}
              {notice.aceptadoSmtpEn ? `; aceptado ${formatInstant(notice.aceptadoSmtpEn)}` : ''})
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ExportTab({ item }: { item: Request }) {
  const { runWithReauth } = useReauth();
  const mutation = useMutation({
    mutationFn: () => runWithReauth(() => downloadExport(item.id)),
  });
  const error = mutation.error ? describeError(mutation.error) : null;
  return (
    <section aria-labelledby="exportacion" className="panel">
      <h2 id="exportacion">Exportación de datos del titular</h2>
      <p>
        Descarga un archivo JSON con los datos del titular. No se guarda en caché ni genera un
        enlace público, y no incluye un PDF.
      </p>
      {!item.identidadVerificada ? (
        <Notice tone="warning" title="Identidad sin acreditar">
          La exportación solo está disponible cuando la identidad del titular está acreditada.
        </Notice>
      ) : null}
      {error ? <ErrorNotice error={error} /> : null}
      {mutation.isSuccess ? (
        <Notice tone="success" title="Descarga iniciada">
          El archivo se entregó al navegador. Guárdalo solo donde corresponda y elimínalo después.
        </Notice>
      ) : null}
      <button
        type="button"
        className="button"
        disabled={!item.identidadVerificada || mutation.isPending}
        onClick={() => mutation.mutate()}
      >
        {mutation.isPending ? 'Preparando…' : 'Descargar JSON'}
      </button>
    </section>
  );
}

export function PrivacyRequestPage() {
  const { requestId = '' } = useParams();
  const query = useAdminResource<Request>(
    privacyKeys.detail(requestId),
    `/admin/privacy/requests/${encodeURIComponent(requestId)}`,
  );
  const reload = () => void query.refetch();
  const item = query.data?.data;

  return (
    <ResourceState
      isPending={query.isPending}
      error={query.error}
      onRetry={reload}
      loadingLabel="Cargando solicitud"
    >
      {item ? (
        <div className="stack">
          <PageHeader
            title={`Solicitud ${item.folio}`}
            description={typeLabels[item.tipo]}
            actions={<PrivacyStateBadge estado={item.estado} />}
          />
          <p>
            <Link to="/privacidad">Volver a las solicitudes</Link>
          </p>
          <Tabs
            label="Secciones del expediente"
            tabs={[
              { id: 'expediente', label: 'Expediente', content: <FileTab item={item} /> },
              {
                id: 'identidad',
                label: 'Identidad',
                content: <IdentityTab key={item.version} item={item} onReload={reload} />,
              },
              {
                id: 'mensajes',
                label: 'Mensajes',
                content: <MessagesTab key={item.version} item={item} onReload={reload} />,
              },
              {
                id: 'ampliaciones',
                label: 'Ampliaciones',
                content: <ExtensionsTab key={item.version} item={item} onReload={reload} />,
              },
              {
                id: 'resolucion',
                label: 'Resolución',
                content: <ResolutionTab key={item.version} item={item} onReload={reload} />,
              },
              {
                id: 'ejecucion',
                label: 'Ejecución',
                content: <ExecutionTab key={item.version} item={item} onReload={reload} />,
              },
              { id: 'avisos', label: 'Avisos', content: <NoticesTab item={item} /> },
              { id: 'exportacion', label: 'Exportación', content: <ExportTab item={item} /> },
            ]}
          />
        </div>
      ) : null}
    </ResourceState>
  );
}
