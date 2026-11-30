import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { Link, useParams } from 'react-router-dom';
import { isImplemented } from '@/app/views';
import { MediaField } from '@/features/media/MediaField';
import { unitKeys, type AdminUnit } from '@/features/units/api';
import { useAdminResource } from '@/shared/api/queries';
import { useAdminMutation } from '@/shared/api/use-admin-mutation';
import { useServerFormErrors } from '@/shared/forms/use-server-form-errors';
import { useUnsavedChanges } from '@/shared/forms/use-unsaved-changes';
import { isApiError } from '@/shared/http/problem';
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
  buildCardInput,
  cardKeys,
  runCardAction,
  saveCard,
  type AdminCard,
  type CardAction,
} from './api';
import { CardStatusBadge } from './card-status';
import { cardFormSchema, CARD_FIELDS, type CardForm } from './card-form';

const actionCopy: Record<
  CardAction,
  { button: string; title: string; description: string; tone: 'default' | 'danger' }
> = {
  publish: {
    button: 'Publicar',
    title: 'Publicar carta',
    description:
      'El servidor exige la imagen base y tres imágenes distintas de evolución en orden 1 a 3. Los precios son fijos.',
    tone: 'default',
  },
  disable: {
    button: 'Deshabilitar',
    title: 'Deshabilitar carta',
    description:
      'Las cartas ya obtenidas siguen visibles. Se impiden nuevos intentos finales que la requieran; los abiertos conservan su derecho.',
    tone: 'danger',
  },
  enable: {
    button: 'Habilitar',
    title: 'Volver a habilitar carta',
    description: 'El servidor valida que la carta siga completa antes de habilitarla.',
    tone: 'default',
  },
};

function actionsFor(card: AdminCard): CardAction[] {
  if (card.estado === 'BORRADOR') return ['publish'];
  if (card.estado === 'PUBLICADO') {
    return card.tieneCambiosSinPublicar ? ['publish', 'disable'] : ['disable'];
  }
  return ['enable'];
}

function CardEditor({
  unit,
  card,
  onReload,
}: {
  unit: AdminUnit;
  card: AdminCard | null;
  onReload: () => void;
}) {
  const [dialog, setDialog] = useState<CardAction | null>(null);
  const form = useForm<CardForm>({
    resolver: zodResolver(cardFormSchema),
    defaultValues: {
      nombre: card?.nombre ?? '',
      descripcion: card?.descripcion ?? '',
      imagenBaseMediaId: card?.imagenBaseMediaId ?? null,
    },
  });
  const blocker = useUnsavedChanges(form.formState.isDirty);

  useEffect(() => {
    form.reset({
      nombre: card?.nombre ?? '',
      descripcion: card?.descripcion ?? '',
      imagenBaseMediaId: card?.imagenBaseMediaId ?? null,
    });
  }, [card, form]);

  const invalidate = [cardKeys.byUnit(unit.id), unitKeys.detail(unit.id)];
  const save = useAdminMutation<CardForm, AdminCard>({
    request: (values, { idempotencyKey }) =>
      saveCard(
        unit.id,
        unit.version,
        card
          ? buildCardInput(card, values)
          : {
              nombre: values.nombre,
              descripcion: values.descripcion,
              imagenBaseMediaId: values.imagenBaseMediaId,
              evoluciones: [],
            },
        idempotencyKey,
      ),
    invalidate: (data) => [...invalidate, cardKeys.detail(data.id)],
  });
  const action = useAdminMutation<{ action: CardAction; motivo: string }, AdminCard>({
    request: (variables, { idempotencyKey }) => {
      if (!card) throw new Error('La carta aún no existe.');
      return runCardAction(
        card.id,
        variables.action,
        card.version,
        variables.motivo,
        idempotencyKey,
      );
    },
    invalidate: [...invalidate, ...(card ? [cardKeys.detail(card.id)] : [])],
  });

  const general = useServerFormErrors(form.setError, save.description, CARD_FIELDS);
  const conflict = save.conflict || action.conflict;
  const available = card ? actionsFor(card) : [];
  const selected = dialog;

  return (
    <div className="stack">
      <PageHeader
        title={card ? card.nombre : `Carta de ${unit.nombre}`}
        description={`Carta única de la unidad ${unit.nombre}`}
        actions={card ? <CardStatusBadge estado={card.estado} /> : null}
      />
      <p>
        <Link to={`/unidades/${unit.id}`}>Volver a la unidad</Link>
      </p>
      {conflict ? (
        <ConflictNotice
          onReload={() => {
            save.reset();
            action.reset();
            onReload();
          }}
        />
      ) : null}
      {unit.estructuraFijada ? (
        <Notice tone="warning" title="Estructura fijada">
          La unidad ya fue utilizada: la identidad de la carta no se puede sustituir. El servidor
          valida qué correcciones del borrador admite.
        </Notice>
      ) : null}
      {card === null ? (
        <Notice tone="info" title="Esta unidad aún no tiene carta">
          Guarda un nombre y una descripción para crear la carta como borrador. Las imágenes pueden
          faltar mientras sea borrador.
        </Notice>
      ) : card.tieneCambiosSinPublicar ? (
        <Notice tone="warning" title="Cambios sin publicar">
          Los jugadores ven la última revisión publicada hasta que publiques los cambios del
          borrador.
        </Notice>
      ) : null}
      <section aria-labelledby="datos-carta" className="panel">
        <h2 id="datos-carta">Datos de la carta</h2>
        {save.description && !save.conflict && general ? <ErrorNotice error={general} /> : null}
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
          <Controller
            control={form.control}
            name="imagenBaseMediaId"
            render={({ field }) => (
              <MediaField
                label="Imagen base"
                uso="CARTA_BASE"
                value={field.value}
                onChange={(id) => field.onChange(id)}
                error={form.formState.errors.imagenBaseMediaId?.message}
              />
            )}
          />
          <button
            type="submit"
            className="button"
            disabled={save.isPending || (card !== null && !form.formState.isDirty)}
          >
            {save.isPending ? 'Guardando…' : card ? 'Guardar cambios' : 'Crear carta'}
          </button>
          {save.isSuccess && !form.formState.isDirty ? (
            <p role="status" className="field__hint">
              Cambios guardados.
            </p>
          ) : null}
        </form>
      </section>
      {card ? (
        <>
          <section aria-labelledby="evoluciones-carta" className="panel">
            <h2 id="evoluciones-carta">Evoluciones</h2>
            <p>
              {card.evoluciones.filter((stage) => stage.imagenMediaId).length} de 3 etapas con
              imagen.
            </p>
            {isImplemented('V13') ? (
              <Link to={`/cartas/${card.id}/evoluciones`}>Administrar evoluciones</Link>
            ) : null}
          </section>
          <section aria-labelledby="estado-carta" className="panel">
            <h2 id="estado-carta">Publicación y estado</h2>
            {action.description && !action.conflict ? (
              <ErrorNotice error={action.description} />
            ) : null}
            <div className="toolbar">
              {available.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={
                    actionCopy[item].tone === 'danger' ? 'button button--danger' : 'button'
                  }
                  onClick={() => {
                    action.reset();
                    setDialog(item);
                  }}
                  disabled={form.formState.isDirty}
                >
                  {item === 'publish' && card.estado === 'PUBLICADO'
                    ? 'Publicar cambios'
                    : actionCopy[item].button}
                </button>
              ))}
            </div>
            {form.formState.isDirty ? (
              <p className="field__hint">
                Guarda o descarta los cambios antes de cambiar el estado.
              </p>
            ) : null}
            <p className="field__hint">Versión de la carta: {card.version}.</p>
          </section>
        </>
      ) : null}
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
      <UnsavedChangesDialog blocker={blocker} />
    </div>
  );
}

export function CardPage() {
  const { unitId = '' } = useParams();
  const unit = useAdminResource<AdminUnit>(
    unitKeys.detail(unitId),
    `/admin/units/${encodeURIComponent(unitId)}`,
  );
  const card = useAdminResource<AdminCard>(
    cardKeys.byUnit(unitId),
    `/admin/units/${encodeURIComponent(unitId)}/card`,
  );
  const missing = isApiError(card.error) && card.error.status === 404;

  return (
    <ResourceState
      isPending={unit.isPending || card.isPending}
      error={unit.error ?? (missing ? null : card.error)}
      onRetry={() => {
        void unit.refetch();
        void card.refetch();
      }}
      loadingLabel="Cargando carta"
    >
      {unit.data ? (
        <CardEditor
          unit={unit.data.data}
          card={missing ? null : (card.data?.data ?? null)}
          onReload={() => {
            void unit.refetch();
            void card.refetch();
          }}
        />
      ) : null}
    </ResourceState>
  );
}
