import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAdminResource, useCursorList } from '@/shared/api/queries';
import { useAdminMutation } from '@/shared/api/use-admin-mutation';
import { formatInstant } from '@/shared/api/format';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { ConflictNotice } from '@/shared/ui/ConflictNotice';
import { DataTable } from '@/shared/ui/DataTable';
import { Drawer } from '@/shared/ui/Drawer';
import { EmptyState } from '@/shared/ui/EmptyState';
import { LoadMore } from '@/shared/ui/LoadMore';
import { Notice } from '@/shared/ui/Notice';
import { PageHeader } from '@/shared/ui/PageHeader';
import { ResourceState } from '@/shared/ui/ResourceState';
import { SelectField } from '@/shared/ui/SelectField';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { playerKeys, type AdminPlayer } from '@/features/players/api';
import {
  createSanction,
  moderationKeys,
  revokeSanction,
  sanctionState,
  type Sanction,
  type SanctionDraft,
  type SanctionState,
} from './api';

const stateLabels: Record<
  SanctionState,
  { label: string; tone: 'success' | 'neutral' | 'warning' }
> = {
  VIGENTE: { label: 'Vigente', tone: 'warning' },
  LEVANTADA: { label: 'Levantada', tone: 'neutral' },
  VENCIDA: { label: 'Vencida', tone: 'neutral' },
};

const typeLabels: Record<Sanction['tipo'], string> = {
  TEMPORAL: 'Suspensión temporal',
  BLOQUEO: 'Bloqueo',
};

const sanctionOptions = [
  { value: 'TEMPORAL-1', label: 'Suspensión de 1 día' },
  { value: 'TEMPORAL-3', label: 'Suspensión de 3 días' },
  { value: 'TEMPORAL-7', label: 'Suspensión de 7 días' },
  { value: 'BLOQUEO', label: 'Bloqueo sin vencimiento' },
];

function SanctionStateBadge({ sanction }: { sanction: Sanction }) {
  const state = stateLabels[sanctionState(sanction)];
  return <StatusBadge label={state.label} tone={state.tone} />;
}

function SanctionDetail({
  sanctionId,
  playerId,
  onClose,
}: {
  sanctionId: string;
  playerId: string;
  onClose: () => void;
}) {
  const [revoking, setRevoking] = useState(false);
  const query = useAdminResource<Sanction>(
    moderationKeys.sanction(sanctionId),
    `/admin/sanctions/${encodeURIComponent(sanctionId)}`,
  );
  const sanction = query.data?.data ?? null;
  const revoke = useAdminMutation<string, Sanction>({
    request: (motivo, { idempotencyKey }) => {
      if (!sanction) throw new Error('La sanción no está disponible.');
      return revokeSanction(sanction.id, sanction.version, motivo, idempotencyKey);
    },
    invalidate: [moderationKeys.sanctions(playerId), moderationKeys.sanction(sanctionId)],
  });

  return (
    <Drawer title="Detalle de la sanción" onClose={onClose}>
      <ResourceState
        isPending={query.isPending}
        error={query.error}
        onRetry={() => void query.refetch()}
        loadingLabel="Cargando sanción"
      >
        {sanction ? (
          <div className="stack">
            {revoke.conflict ? (
              <ConflictNotice
                onReload={() => {
                  revoke.reset();
                  void query.refetch();
                }}
              />
            ) : null}
            <dl className="dl">
              <dt>Tipo</dt>
              <dd>{typeLabels[sanction.tipo]}</dd>
              <dt>Estado</dt>
              <dd>
                <SanctionStateBadge sanction={sanction} />
              </dd>
              <dt>Inicio</dt>
              <dd>{formatInstant(sanction.inicio)}</dd>
              <dt>Vence</dt>
              <dd>{sanction.venceEn ? formatInstant(sanction.venceEn) : 'No vence'}</dd>
              <dt>Levantada</dt>
              <dd>{sanction.levantadaEn ? formatInstant(sanction.levantadaEn) : 'No levantada'}</dd>
              <dt>Motivo</dt>
              <dd>{sanction.motivo}</dd>
            </dl>
            {sanction.vigente ? (
              <button
                type="button"
                className="button button--danger"
                onClick={() => {
                  revoke.reset();
                  setRevoking(true);
                }}
              >
                Levantar sanción
              </button>
            ) : null}
            {revoke.isSuccess ? (
              <p role="status" className="field__hint">
                Sanción levantada.
              </p>
            ) : null}
          </div>
        ) : null}
      </ResourceState>
      {revoking && sanction ? (
        <ConfirmDialog
          title="Levantar sanción"
          description="Levantar esta sanción no levanta otras ni un bloqueo independiente, no reanuda intentos cancelados y no cambia resultados anteriores."
          confirmLabel="Levantar"
          requireReason
          tone="danger"
          onConfirm={(motivo) => revoke.mutateAsync(motivo)}
          onClose={() => setRevoking(false)}
        />
      ) : null}
    </Drawer>
  );
}

function CreateSanction({ playerId }: { playerId: string }) {
  const [choice, setChoice] = useState('TEMPORAL-1');
  const [confirming, setConfirming] = useState(false);
  const mutation = useAdminMutation<string, Sanction>({
    request: (motivo, { idempotencyKey }) => {
      const draft: SanctionDraft =
        choice === 'BLOQUEO'
          ? { tipo: 'BLOQUEO', motivo }
          : {
              tipo: 'TEMPORAL',
              duracionDias: Number(choice.split('-')[1]) as 1 | 3 | 7,
              motivo,
            };
      return createSanction(playerId, draft, idempotencyKey);
    },
    invalidate: [moderationKeys.sanctions(playerId), playerKeys.detail(playerId)],
  });
  const selected = sanctionOptions.find((option) => option.value === choice);

  return (
    <section aria-labelledby="nueva-sancion" className="panel">
      <h2 id="nueva-sancion">Aplicar sanción</h2>
      <p className="field__hint">
        La suspensión corre desde la hora UTC del servidor y no escala sola. Aplicarla cancela el
        intento en curso sin consumo ni recompensa. Requiere confirmar tu identidad.
      </p>
      {mutation.isSuccess ? (
        <p role="status" className="field__hint">
          Sanción aplicada.
        </p>
      ) : null}
      <SelectField
        label="Tipo de sanción"
        options={sanctionOptions}
        value={choice}
        onChange={(event) => setChoice(event.target.value)}
      />
      <button
        type="button"
        className="button button--danger"
        onClick={() => {
          mutation.reset();
          setConfirming(true);
        }}
      >
        Aplicar sanción
      </button>
      {confirming ? (
        <ConfirmDialog
          title="Aplicar sanción"
          description={`Se aplicará: ${selected?.label ?? ''}. La sanción no revoca derechos de privacidad y no afecta cuentas administrativas.`}
          confirmLabel="Aplicar"
          requireReason
          tone="danger"
          onConfirm={(motivo) => mutation.mutateAsync(motivo)}
          onClose={() => setConfirming(false)}
        />
      ) : null}
    </section>
  );
}

export function SanctionsPage() {
  const { playerId = '' } = useParams();
  const [detailId, setDetailId] = useState<string | null>(null);
  const player = useAdminResource<AdminPlayer>(
    playerKeys.detail(playerId),
    `/admin/players/${encodeURIComponent(playerId)}`,
  );
  const list = useCursorList<Sanction>(
    moderationKeys.sanctions(playerId),
    `/admin/players/${encodeURIComponent(playerId)}/sanctions`,
  );

  return (
    <ResourceState
      isPending={player.isPending || list.isPending}
      error={player.error ?? list.error}
      onRetry={() => {
        void player.refetch();
        void list.refetch();
      }}
      loadingLabel="Cargando sanciones"
    >
      <div className="stack">
        <PageHeader
          title={`Sanciones de ${player.data?.data.jugador.nombreVisible ?? 'jugador'}`}
          description="Historial, vigencia y acciones de moderación de la cuenta."
        />
        <p>
          <Link to={`/jugadores/${playerId}`}>Volver al expediente</Link>
        </p>
        {list.items.some((sanction) => sanction.vigente) ? (
          <Notice tone="warning" title="Sanción vigente">
            La cuenta tiene al menos una sanción vigente. Las fechas están en la zona horaria de tu
            navegador.
          </Notice>
        ) : null}
        {list.items.length === 0 ? (
          <EmptyState title="Sin sanciones">
            <p>Esta cuenta no tiene sanciones registradas.</p>
          </EmptyState>
        ) : (
          <>
            <DataTable
              caption="Sanciones"
              rows={list.items}
              rowKey={(sanction) => sanction.id}
              columns={[
                { id: 'tipo', header: 'Tipo', cell: (sanction) => typeLabels[sanction.tipo] },
                {
                  id: 'estado',
                  header: 'Estado',
                  cell: (sanction) => <SanctionStateBadge sanction={sanction} />,
                },
                {
                  id: 'inicio',
                  header: 'Inicio',
                  cell: (sanction) => formatInstant(sanction.inicio),
                },
                {
                  id: 'vence',
                  header: 'Vence',
                  cell: (sanction) =>
                    sanction.venceEn ? formatInstant(sanction.venceEn) : 'No vence',
                },
                {
                  id: 'detalle',
                  header: 'Detalle',
                  cell: (sanction) => (
                    <button
                      type="button"
                      className="button button--secondary"
                      onClick={() => setDetailId(sanction.id)}
                    >
                      Ver detalle
                      <span className="visually-hidden">
                        {' '}
                        de la sanción de tipo {typeLabels[sanction.tipo]} iniciada el{' '}
                        {formatInstant(sanction.inicio)}
                      </span>
                    </button>
                  ),
                },
              ]}
            />
            <LoadMore
              hasMore={list.hasNextPage}
              isLoading={list.isFetchingNextPage}
              onLoadMore={() => void list.fetchNextPage()}
            />
          </>
        )}
        <CreateSanction playerId={playerId} />
        {detailId ? (
          <SanctionDetail
            sanctionId={detailId}
            playerId={playerId}
            onClose={() => setDetailId(null)}
          />
        ) : null}
      </div>
    </ResourceState>
  );
}
