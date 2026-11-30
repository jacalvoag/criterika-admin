import { useEffect, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Link, useParams } from 'react-router-dom';
import { MediaField } from '@/features/media/MediaField';
import { unitKeys, type AdminUnit } from '@/features/units/api';
import { useAdminResource } from '@/shared/api/queries';
import { useAdminMutation } from '@/shared/api/use-admin-mutation';
import { useUnsavedChanges } from '@/shared/forms/use-unsaved-changes';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { ConflictNotice } from '@/shared/ui/ConflictNotice';
import { ErrorNotice } from '@/shared/ui/ErrorNotice';
import { Notice } from '@/shared/ui/Notice';
import { PageHeader } from '@/shared/ui/PageHeader';
import { ResourceState } from '@/shared/ui/ResourceState';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { UnsavedChangesDialog } from '@/shared/ui/UnsavedChangesDialog';
import {
  buildCardInput,
  cardKeys,
  runStageAction,
  saveCard,
  type AdminCard,
  type StageAction,
} from './api';
import { CardStatusBadge } from './card-status';

type StageForm = { etapas: { etapa: number; imagenMediaId: string | null }[] };

function formFromCard(card: AdminCard): StageForm {
  return {
    etapas: [...card.evoluciones]
      .sort((a, b) => a.etapa - b.etapa)
      .map((stage) => ({ etapa: stage.etapa, imagenMediaId: stage.imagenMediaId })),
  };
}

function Editor({
  card,
  unit,
  onReload,
}: {
  card: AdminCard;
  unit: AdminUnit;
  onReload: () => void;
}) {
  const [dialog, setDialog] = useState<{ stage: number; action: StageAction } | null>(null);
  const form = useForm<StageForm>({ defaultValues: formFromCard(card) });
  const blocker = useUnsavedChanges(form.formState.isDirty);
  const watched = useWatch({ control: form.control, name: 'etapas' });

  useEffect(() => {
    form.reset(formFromCard(card));
  }, [card, form]);

  const invalidate = [
    cardKeys.detail(card.id),
    cardKeys.byUnit(card.unidadId),
    unitKeys.detail(card.unidadId),
  ];
  const save = useAdminMutation<StageForm, AdminCard>({
    request: (values, { idempotencyKey }) =>
      saveCard(
        card.unidadId,
        unit.version,
        buildCardInput(card, { evoluciones: values.etapas }),
        idempotencyKey,
      ),
    invalidate,
  });
  const stageAction = useAdminMutation<
    { stage: number; action: StageAction; motivo: string },
    AdminCard
  >({
    request: (variables, { idempotencyKey }) =>
      runStageAction(
        card.id,
        variables.stage,
        variables.action,
        card.version,
        variables.motivo,
        idempotencyKey,
      ),
    invalidate,
  });

  const conflict = save.conflict || stageAction.conflict;
  const images = (watched ?? []).map((stage) => stage.imagenMediaId).filter(Boolean);
  const hasDuplicates = new Set(images).size !== images.length;
  const stages = [...card.evoluciones].sort((a, b) => a.etapa - b.etapa);

  return (
    <div className="stack">
      <PageHeader
        title={`Evoluciones de ${card.nombre}`}
        description="Tres etapas lineales con precio fijo y una imagen distinta por etapa."
        actions={<CardStatusBadge estado={card.estado} />}
      />
      <p>
        <Link to={`/unidades/${card.unidadId}/carta`}>Volver a la carta</Link>
      </p>
      {conflict ? (
        <ConflictNotice
          onReload={() => {
            save.reset();
            stageAction.reset();
            onReload();
          }}
        />
      ) : null}
      {hasDuplicates ? (
        <Notice tone="warning" title="Imágenes repetidas">
          Cada etapa debe usar una imagen distinta. El servidor lo valida al publicar.
        </Notice>
      ) : null}
      {save.description && !save.conflict ? <ErrorNotice error={save.description} /> : null}
      {stageAction.description && !stageAction.conflict ? (
        <ErrorNotice error={stageAction.description} />
      ) : null}
      <form noValidate onSubmit={form.handleSubmit((values) => save.mutate(values))}>
        {stages.map((stage, index) => (
          <section key={stage.etapa} aria-label={`Etapa ${stage.etapa}`} className="panel">
            <h2>Etapa {stage.etapa}</h2>
            <p>
              Costo fijo: {stage.costoGemas} gemas.{' '}
              <StatusBadge
                label={stage.habilitada ? 'Compra habilitada' : 'Compra deshabilitada'}
                tone={stage.habilitada ? 'success' : 'warning'}
              />
            </p>
            <Controller
              control={form.control}
              name={`etapas.${index}.imagenMediaId`}
              render={({ field }) => (
                <MediaField
                  label={`Imagen de la etapa ${stage.etapa}`}
                  uso="EVOLUCION"
                  value={field.value}
                  onChange={(id) => field.onChange(id)}
                />
              )}
            />
            <button
              type="button"
              className={stage.habilitada ? 'button button--danger' : 'button button--secondary'}
              disabled={form.formState.isDirty}
              onClick={() => {
                stageAction.reset();
                setDialog({ stage: stage.etapa, action: stage.habilitada ? 'disable' : 'enable' });
              }}
            >
              {stage.habilitada
                ? `Deshabilitar compra de la etapa ${stage.etapa}`
                : `Habilitar compra de la etapa ${stage.etapa}`}
            </button>
          </section>
        ))}
        <button
          type="submit"
          className="button"
          disabled={save.isPending || !form.formState.isDirty}
        >
          {save.isPending ? 'Guardando…' : 'Guardar evoluciones'}
        </button>
        {form.formState.isDirty ? (
          <p className="field__hint">
            Guarda o descarta los cambios antes de habilitar o deshabilitar una etapa.
          </p>
        ) : null}
        {save.isSuccess && !form.formState.isDirty ? (
          <p role="status" className="field__hint">
            Cambios guardados.
          </p>
        ) : null}
      </form>
      <p className="field__hint">Versión de la carta: {card.version}.</p>
      {dialog ? (
        <ConfirmDialog
          title={
            dialog.action === 'disable'
              ? `Deshabilitar compra de la etapa ${dialog.stage}`
              : `Habilitar compra de la etapa ${dialog.stage}`
          }
          description={
            dialog.action === 'disable'
              ? 'No se borra la etapa adquirida ni se salta el requisito secuencial. Una etapa posterior puede quedar temporalmente inaccesible.'
              : 'La etapa vuelve a poder comprarse respetando el orden secuencial.'
          }
          confirmLabel={dialog.action === 'disable' ? 'Deshabilitar' : 'Habilitar'}
          requireReason
          tone={dialog.action === 'disable' ? 'danger' : 'default'}
          onConfirm={(motivo) => stageAction.mutateAsync({ ...dialog, motivo })}
          onClose={() => setDialog(null)}
        />
      ) : null}
      <UnsavedChangesDialog blocker={blocker} />
    </div>
  );
}

export function EvolutionsPage() {
  const { cardId = '' } = useParams();
  const card = useAdminResource<AdminCard>(
    cardKeys.detail(cardId),
    `/admin/cards/${encodeURIComponent(cardId)}`,
  );
  const unitId = card.data?.data.unidadId ?? '';
  const unit = useAdminResource<AdminUnit>(
    unitKeys.detail(unitId),
    `/admin/units/${encodeURIComponent(unitId)}`,
    { enabled: unitId !== '' },
  );

  return (
    <ResourceState
      isPending={card.isPending || (unitId !== '' && unit.isPending)}
      error={card.error ?? unit.error}
      onRetry={() => {
        void card.refetch();
        void unit.refetch();
      }}
      loadingLabel="Cargando carta"
    >
      {card.data && unit.data ? (
        <Editor
          card={card.data.data}
          unit={unit.data.data}
          onReload={() => {
            void card.refetch();
            void unit.refetch();
          }}
        />
      ) : null}
    </ResourceState>
  );
}
