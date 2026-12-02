import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useParams } from 'react-router-dom';
import { z } from 'zod';
import { isImplemented } from '@/app/views';
import { useAdminResource, useCursorList } from '@/shared/api/queries';
import { useAdminMutation } from '@/shared/api/use-admin-mutation';
import { formatInstant } from '@/shared/api/format';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { DataTable } from '@/shared/ui/DataTable';
import { EmptyState } from '@/shared/ui/EmptyState';
import { LoadMore } from '@/shared/ui/LoadMore';
import { Notice } from '@/shared/ui/Notice';
import { PageHeader } from '@/shared/ui/PageHeader';
import { ResourceState } from '@/shared/ui/ResourceState';
import { Tabs } from '@/shared/ui/Tabs';
import { TextField } from '@/shared/ui/TextField';
import {
  adjustBalance,
  correctProgress,
  playerKeys,
  requestPersonalData,
  type AdjustmentKind,
  type AdminPlayer,
  type GemMovement,
  type UserProfile,
} from './api';
import { LegalAcceptances } from './LegalAcceptances';
import { AccountStatusBadge, accountStatusLabels } from './player-status';

const movementLabels: Record<GemMovement['tipo'], string> = {
  RECOMPENSA_NIVEL: 'Recompensa de nivel',
  COMPRA_VIDAS: 'Compra de vidas',
  EVOLUCION: 'Evolución de carta',
  AJUSTE_ADMIN: 'Ajuste administrativo',
};

function Summary({ player }: { player: AdminPlayer }) {
  const { economia, progreso, jugador } = player;
  return (
    <div className="stack">
      <section aria-labelledby="estado-jugador" className="panel">
        <h2 id="estado-jugador">Cuenta</h2>
        <dl className="dl">
          <dt>Estado</dt>
          <dd>{accountStatusLabels[jugador.estado]}</dd>
          <dt>Cuenta creada</dt>
          <dd>{formatInstant(jugador.creadaEn)}</dd>
        </dl>
        {isImplemented('V16') ? (
          <Link to={`/jugadores/${jugador.id}/sanciones`}>Ver sanciones del jugador</Link>
        ) : null}
      </section>
      <section aria-labelledby="economia-jugador" className="panel">
        <h2 id="economia-jugador">Economía</h2>
        <dl className="dl">
          <dt>Gemas</dt>
          <dd>{economia.gemas}</dd>
          <dt>XP acumulada</dt>
          <dd>{economia.xp}</dd>
          <dt>Vidas</dt>
          <dd>
            {economia.vidas.totales} de {economia.vidas.maximo} ({economia.vidas.disponibles}{' '}
            disponibles, {economia.vidas.reservadas} reservadas)
          </dd>
          <dt>Próxima regeneración</dt>
          <dd>
            {economia.vidas.proximaRegeneracionEn
              ? formatInstant(economia.vidas.proximaRegeneracionEn)
              : 'Sin regeneración pendiente'}
          </dd>
          <dt>Racha</dt>
          <dd>
            {economia.racha.dias} días ({economia.racha.zonaHoraria})
          </dd>
          <dt>Calculada</dt>
          <dd>{formatInstant(economia.calculadaEn)}</dd>
        </dl>
      </section>
      <section aria-labelledby="progreso-jugador" className="panel">
        <h2 id="progreso-jugador">Progreso</h2>
        <dl className="dl">
          <dt>Unidades completadas</dt>
          <dd>{progreso.unidadesCompletadas}</dd>
          <dt>Niveles completados</dt>
          <dd>{progreso.nivelesCompletados}</dd>
          <dt>Cartas obtenidas</dt>
          <dd>{progreso.cartasObtenidas}</dd>
          <dt>Evoluciones obtenidas</dt>
          <dd>{progreso.evolucionesObtenidas}</dd>
          <dt>Términos desbloqueados</dt>
          <dd>{progreso.terminosDesbloqueados}</dd>
        </dl>
      </section>
    </div>
  );
}

function Movements({ playerId }: { playerId: string }) {
  const list = useCursorList<GemMovement>(
    playerKeys.movements(playerId),
    `/admin/players/${encodeURIComponent(playerId)}/gem-movements`,
  );
  return (
    <ResourceState
      isPending={list.isPending}
      error={list.error}
      onRetry={() => void list.refetch()}
      loadingLabel="Cargando movimientos"
    >
      {list.items.length === 0 ? (
        <EmptyState title="Sin movimientos de gemas">
          <p>El jugador aún no tiene movimientos registrados.</p>
        </EmptyState>
      ) : (
        <>
          <DataTable
            caption="Movimientos de gemas"
            rows={list.items}
            rowKey={(movement) => movement.id}
            columns={[
              {
                id: 'fecha',
                header: 'Fecha',
                cell: (movement) => formatInstant(movement.creadoEn),
              },
              { id: 'tipo', header: 'Tipo', cell: (movement) => movementLabels[movement.tipo] },
              { id: 'cantidad', header: 'Cantidad', cell: (movement) => movement.cantidad },
              {
                id: 'saldo',
                header: 'Saldo posterior',
                cell: (movement) => movement.saldoPosterior,
              },
              { id: 'detalle', header: 'Detalle', cell: (movement) => movement.descripcion },
            ]}
          />
          <LoadMore
            hasMore={list.hasNextPage}
            isLoading={list.isFetchingNextPage}
            onLoadMore={() => void list.fetchNextPage()}
          />
        </>
      )}
    </ResourceState>
  );
}

function PersonalData({ playerId }: { playerId: string }) {
  const [privacyId, setPrivacyId] = useState('');
  const [open, setOpen] = useState(false);
  const access = useAdminMutation<
    { motivo: string; solicitudPrivacidadId: string | null },
    UserProfile
  >({
    request: (input, { idempotencyKey }) => requestPersonalData(playerId, input, idempotencyKey),
  });
  const profile = access.data ?? null;

  return (
    <div className="stack">
      <Notice tone="warning" title="Acceso auditado">
        Consultar datos personales exige un motivo concreto, queda registrado a tu nombre y requiere
        confirmar tu identidad de forma reciente. Los datos solo se muestran aquí y se descartan al
        salir de esta pestaña.
      </Notice>
      {profile ? (
        <section aria-labelledby="datos-personales" className="panel">
          <h2 id="datos-personales">Datos personales</h2>
          <dl className="dl">
            <dt>Nombre</dt>
            <dd>{profile.nombre}</dd>
            <dt>Apellidos</dt>
            <dd>{profile.apellidos}</dd>
            <dt>Fecha de nacimiento</dt>
            <dd>{profile.fechaNacimiento}</dd>
            <dt>Correo</dt>
            <dd>{profile.correo}</dd>
            <dt>Estado de la cuenta</dt>
            <dd>{accountStatusLabels[profile.estado]}</dd>
            <dt>Suspensión hasta</dt>
            <dd>
              {profile.suspensionHasta ? formatInstant(profile.suspensionHasta) : 'Sin suspensión'}
            </dd>
            <dt>Restricciones</dt>
            <dd>
              {profile.restricciones && profile.restricciones.length > 0
                ? profile.restricciones.join(', ')
                : 'Ninguna'}
            </dd>
          </dl>
          <button
            type="button"
            className="button button--secondary"
            onClick={() => {
              access.reset();
              setPrivacyId('');
            }}
          >
            Ocultar datos personales
          </button>
        </section>
      ) : (
        <section aria-labelledby="solicitar-datos" className="panel">
          <h2 id="solicitar-datos">Consultar datos personales</h2>
          <TextField
            label="Solicitud de privacidad relacionada (opcional)"
            hint="Identificador de la solicitud del mismo titular, si la consulta responde a una."
            value={privacyId}
            onChange={(event) => setPrivacyId(event.target.value)}
          />
          <button type="button" className="button" onClick={() => setOpen(true)}>
            Consultar datos personales
          </button>
        </section>
      )}
      {open ? (
        <ConfirmDialog
          title="Consultar datos personales"
          description="Describe la necesidad funcional concreta. No incluyas secretos ni datos personales innecesarios."
          confirmLabel="Consultar"
          requireReason
          reasonLabel="Motivo"
          onConfirm={(motivo) =>
            access.mutateAsync({
              motivo,
              solicitudPrivacidadId: privacyId.trim() === '' ? null : privacyId.trim(),
            })
          }
          onClose={() => setOpen(false)}
        />
      ) : null}
    </div>
  );
}

const adjustmentCopy: Record<
  AdjustmentKind,
  { title: string; label: string; min: number; max: number; field: string }
> = {
  gem: { title: 'Ajustar gemas', label: 'gemas', min: -100000, max: 100000, field: 'Gemas' },
  xp: { title: 'Ajustar XP', label: 'XP', min: -100000, max: 100000, field: 'XP' },
  life: { title: 'Ajustar vidas', label: 'vidas', min: -5, max: 5, field: 'Vidas' },
};

function adjustmentSchema(kind: AdjustmentKind) {
  const { min, max } = adjustmentCopy[kind];
  return z.object({
    cantidad: z
      .number({ error: 'Escribe un número entero.' })
      .int('Escribe un número entero.')
      .min(min, `Mínimo ${min}.`)
      .max(max, `Máximo ${max}.`)
      .refine((value) => value !== 0, 'La cantidad no puede ser cero.'),
    casoRevisionId: z
      .string()
      .trim()
      .refine(
        (value) => value === '' || z.uuid().safeParse(value).success,
        'Escribe un identificador de caso válido.',
      ),
  });
}

type AdjustmentValues = { cantidad: number; casoRevisionId: string };

function AdjustmentForm({ playerId, kind }: { playerId: string; kind: AdjustmentKind }) {
  const copy = adjustmentCopy[kind];
  const [pending, setPending] = useState<AdjustmentValues | null>(null);
  const form = useForm<AdjustmentValues>({
    resolver: zodResolver(adjustmentSchema(kind)),
    defaultValues: { cantidad: undefined, casoRevisionId: '' },
  });
  const mutation = useAdminMutation<
    AdjustmentValues & { motivo: string },
    { campo: string; cantidad: number }
  >({
    request: (values, { idempotencyKey }) =>
      adjustBalance(
        playerId,
        kind,
        {
          cantidad: values.cantidad,
          motivo: values.motivo,
          casoRevisionId: values.casoRevisionId === '' ? null : values.casoRevisionId,
        },
        idempotencyKey,
      ),
    invalidate: [playerKeys.detail(playerId), playerKeys.movements(playerId)],
    onSuccess: () => form.reset(),
  });

  return (
    <section aria-label={copy.title} className="panel">
      <h3>{copy.title}</h3>
      <form noValidate onSubmit={form.handleSubmit((values) => setPending(values))}>
        <TextField
          label={`Cantidad de ${copy.label}`}
          type="number"
          inputMode="numeric"
          hint={`Entre ${copy.min} y ${copy.max}; negativo para restar.`}
          error={form.formState.errors.cantidad?.message}
          {...form.register('cantidad', { valueAsNumber: true })}
        />
        <TextField
          label={`Caso de revisión de ${copy.label} (opcional)`}
          error={form.formState.errors.casoRevisionId?.message}
          {...form.register('casoRevisionId')}
        />
        <button type="submit" className="button">
          Revisar ajuste de {copy.label}
        </button>
      </form>
      {mutation.isSuccess ? (
        <p role="status" className="field__hint">
          Ajuste de {copy.label} aplicado.
        </p>
      ) : null}
      {pending ? (
        <ConfirmDialog
          title={`Confirmar ajuste de ${copy.label}`}
          description={`Se registrará un ajuste de ${pending.cantidad} en ${copy.field}. El ajuste es permanente y no reescribe movimientos previos.`}
          confirmLabel="Aplicar ajuste"
          requireReason
          tone="danger"
          onConfirm={(motivo) => mutation.mutateAsync({ ...pending, motivo })}
          onClose={() => setPending(null)}
        />
      ) : null}
    </section>
  );
}

const progressSchema = z.object({
  intentoAprobadoId: z.uuid('Escribe un identificador de intento válido.'),
});

function ProgressCorrectionForm({ playerId }: { playerId: string }) {
  const [pending, setPending] = useState<string | null>(null);
  const form = useForm<{ intentoAprobadoId: string }>({
    resolver: zodResolver(progressSchema),
    defaultValues: { intentoAprobadoId: '' },
  });
  const mutation = useAdminMutation<{ intentoAprobadoId: string; motivo: string }, unknown>({
    request: (values, { idempotencyKey }) => correctProgress(playerId, values, idempotencyKey),
    invalidate: [playerKeys.detail(playerId), playerKeys.movements(playerId)],
    onSuccess: () => form.reset(),
  });

  return (
    <section aria-label="Corregir progreso" className="panel">
      <h3>Corregir progreso</h3>
      <p className="field__hint">
        Reconstruye el progreso legítimo desde un intento aprobado del jugador; no acredita niveles
        arbitrarios ni duplica recompensas.
      </p>
      <form
        noValidate
        onSubmit={form.handleSubmit((values) => setPending(values.intentoAprobadoId))}
      >
        <TextField
          label="Intento aprobado"
          error={form.formState.errors.intentoAprobadoId?.message}
          {...form.register('intentoAprobadoId')}
        />
        <button type="submit" className="button">
          Revisar corrección de progreso
        </button>
      </form>
      {mutation.isSuccess ? (
        <p role="status" className="field__hint">
          Corrección de progreso aplicada.
        </p>
      ) : null}
      {pending ? (
        <ConfirmDialog
          title="Confirmar corrección de progreso"
          description="Se aplicarán las recompensas y el progreso que falten una sola vez. Si el intento no tiene progreso que restaurar, el servidor lo rechazará."
          confirmLabel="Aplicar corrección"
          requireReason
          tone="danger"
          onConfirm={(motivo) => mutation.mutateAsync({ intentoAprobadoId: pending, motivo })}
          onClose={() => setPending(null)}
        />
      ) : null}
    </section>
  );
}

function Adjustments({ playerId }: { playerId: string }) {
  return (
    <div className="stack">
      <Notice tone="warning" title="Correcciones permanentes">
        Cada ajuste exige un motivo, confirmar tu identidad de forma reciente y queda registrado. No
        sirven para configurar la economía.
      </Notice>
      <AdjustmentForm playerId={playerId} kind="gem" />
      <AdjustmentForm playerId={playerId} kind="xp" />
      <AdjustmentForm playerId={playerId} kind="life" />
      <ProgressCorrectionForm playerId={playerId} />
    </div>
  );
}

export function PlayerPage() {
  const { playerId = '' } = useParams();
  const query = useAdminResource<AdminPlayer>(
    playerKeys.detail(playerId),
    `/admin/players/${encodeURIComponent(playerId)}`,
  );

  return (
    <ResourceState
      isPending={query.isPending}
      error={query.error}
      onRetry={() => void query.refetch()}
      loadingLabel="Cargando jugador"
    >
      {query.data ? (
        <div className="stack">
          <PageHeader
            title={query.data.data.jugador.nombreVisible}
            description="Expediente del jugador"
            actions={<AccountStatusBadge estado={query.data.data.jugador.estado} />}
          />
          <p>
            <Link to="/jugadores">Volver a jugadores</Link>
          </p>
          <Tabs
            label="Expediente del jugador"
            tabs={[
              { id: 'resumen', label: 'Resumen', content: <Summary player={query.data.data} /> },
              {
                id: 'movimientos',
                label: 'Movimientos',
                content: <Movements playerId={playerId} />,
              },
              {
                id: 'datos',
                label: 'Datos personales',
                content: <PersonalData playerId={playerId} />,
              },
              {
                id: 'aceptaciones',
                label: 'Aceptaciones legales',
                content: <LegalAcceptances key={playerId} playerId={playerId} />,
              },
              { id: 'ajustes', label: 'Ajustes', content: <Adjustments playerId={playerId} /> },
            ]}
          />
        </div>
      ) : null}
    </ResourceState>
  );
}
