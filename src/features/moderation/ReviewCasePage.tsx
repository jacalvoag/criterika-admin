import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useParams } from 'react-router-dom';
import { useAdminResource } from '@/shared/api/queries';
import { useAdminMutation } from '@/shared/api/use-admin-mutation';
import { formatInstant } from '@/shared/api/format';
import { useServerFormErrors } from '@/shared/forms/use-server-form-errors';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { ConflictNotice } from '@/shared/ui/ConflictNotice';
import { ErrorNotice } from '@/shared/ui/ErrorNotice';
import { Notice } from '@/shared/ui/Notice';
import { PageHeader } from '@/shared/ui/PageHeader';
import { ResourceState } from '@/shared/ui/ResourceState';
import { SelectField } from '@/shared/ui/SelectField';
import { TextAreaField } from '@/shared/ui/TextAreaField';
import { moderationKeys, resolveCase, type ReviewCase } from './api';
import { CaseStateBadge, caseTypeLabels } from './ReviewCasesPage';
import { parseCorrectionIds, resolutionSchema, type ResolutionForm } from './review-form';

const resultOptions = [
  { value: 'DESCARTADO', label: 'Descartado: no requiere corrección' },
  { value: 'CORREGIDO', label: 'Corregido: ya se aplicaron correcciones' },
];

const RESOLUTION_FIELDS = ['resultado', 'motivo'];

function ResolutionFormView({ item, onReload }: { item: ReviewCase; onReload: () => void }) {
  const [confirmed, setConfirmed] = useState(false);
  const [reviewing, setReviewing] = useState<ResolutionForm | null>(null);
  const form = useForm<ResolutionForm>({
    resolver: zodResolver(resolutionSchema),
    defaultValues: { resultado: 'DESCARTADO', motivo: '', correcciones: '' },
  });
  const mutation = useAdminMutation<ResolutionForm, ReviewCase>({
    request: (values, { idempotencyKey }) =>
      resolveCase(
        item.id,
        item.version,
        {
          resultado: values.resultado,
          motivo: values.motivo,
          correccionesIds: parseCorrectionIds(values.correcciones),
        },
        idempotencyKey,
      ),
    invalidate: [moderationKeys.case(item.id), moderationKeys.cases],
    onSuccess: () => setConfirmed(true),
  });
  const general = useServerFormErrors(form.setError, mutation.description, RESOLUTION_FIELDS);

  return (
    <section aria-labelledby="resolver-caso" className="panel">
      <h2 id="resolver-caso">Registrar resolución</h2>
      <p className="field__hint">
        Resolver un caso no cambia saldos por sí solo. Marcarlo como corregido exige referenciar
        ajustes ya aplicados al mismo jugador.
      </p>
      {mutation.conflict ? (
        <ConflictNotice
          onReload={() => {
            mutation.reset();
            onReload();
          }}
        />
      ) : general ? (
        <ErrorNotice error={general} />
      ) : null}
      <form noValidate onSubmit={form.handleSubmit((values) => setReviewing(values))}>
        <SelectField
          label="Resultado"
          options={resultOptions}
          error={form.formState.errors.resultado?.message}
          {...form.register('resultado')}
        />
        <TextAreaField
          label="Motivo"
          hint="Entre 10 y 500 caracteres; no incluyas datos personales innecesarios."
          error={form.formState.errors.motivo?.message}
          {...form.register('motivo')}
        />
        <TextAreaField
          label="Correcciones aplicadas"
          hint="Un identificador de ajuste por línea. Opcional si el resultado es descartado."
          error={form.formState.errors.correcciones?.message}
          {...form.register('correcciones')}
        />
        <button type="submit" className="button" disabled={mutation.isPending || confirmed}>
          {mutation.isPending ? 'Registrando…' : 'Revisar resolución'}
        </button>
      </form>
      {reviewing ? (
        <ConfirmDialog
          title="Revisar la resolución del caso"
          description="El caso quedará resuelto y la decisión no se puede editar después. Comprueba los datos antes de registrarla."
          confirmLabel="Registrar resolución"
          summary={[
            {
              label: 'Resultado',
              value:
                resultOptions.find((option) => option.value === reviewing.resultado)?.label ?? '',
            },
            { label: 'Motivo', value: reviewing.motivo.trim() },
            {
              label: 'Correcciones aplicadas',
              value:
                parseCorrectionIds(reviewing.correcciones).length === 0
                  ? 'Ninguna'
                  : parseCorrectionIds(reviewing.correcciones).join('; '),
            },
          ]}
          onConfirm={() => mutation.mutateAsync(reviewing).catch(() => undefined)}
          onClose={() => setReviewing(null)}
        />
      ) : null}
    </section>
  );
}

export function ReviewCasePage() {
  const { caseId = '' } = useParams();
  const query = useAdminResource<ReviewCase>(
    moderationKeys.case(caseId),
    `/admin/review-cases/${encodeURIComponent(caseId)}`,
  );

  return (
    <ResourceState
      isPending={query.isPending}
      error={query.error}
      onRetry={() => void query.refetch()}
      loadingLabel="Cargando caso"
    >
      {query.data ? (
        <div className="stack">
          <PageHeader
            title={caseTypeLabels[query.data.data.tipo]}
            description="Caso de revisión de inconsistencia"
            actions={<CaseStateBadge estado={query.data.data.estado} />}
          />
          <p>
            <Link to="/revision">Volver a los casos</Link>
          </p>
          <section aria-labelledby="detalle-caso" className="panel">
            <h2 id="detalle-caso">Detalle</h2>
            <dl className="dl">
              <dt>Detectado</dt>
              <dd>{formatInstant(query.data.data.detectadoEn)}</dd>
              <dt>Descripción</dt>
              <dd>{query.data.data.descripcion}</dd>
              <dt>Resuelto</dt>
              <dd>
                {query.data.data.resueltoEn
                  ? formatInstant(query.data.data.resueltoEn)
                  : 'Sin resolver'}
              </dd>
              <dt>Jugador</dt>
              <dd>
                {query.data.data.jugadorId ? (
                  <Link to={`/jugadores/${query.data.data.jugadorId}`}>Ver expediente</Link>
                ) : (
                  'Sin jugador asociado'
                )}
              </dd>
            </dl>
          </section>
          {query.data.data.estado === 'PENDIENTE' ? (
            <ResolutionFormView
              key={query.data.data.version}
              item={query.data.data}
              onReload={() => void query.refetch()}
            />
          ) : (
            <Notice tone="success" title="Caso resuelto">
              Este caso ya tiene una resolución registrada y no admite cambios.
            </Notice>
          )}
        </div>
      ) : null}
    </ResourceState>
  );
}
