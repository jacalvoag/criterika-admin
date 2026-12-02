import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAdminMutation } from '@/shared/api/use-admin-mutation';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { DataTable } from '@/shared/ui/DataTable';
import { Drawer } from '@/shared/ui/Drawer';
import { LoadMore } from '@/shared/ui/LoadMore';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorNotice } from '@/shared/ui/ErrorNotice';
import { Notice } from '@/shared/ui/Notice';
import { TextField } from '@/shared/ui/TextField';
import {
  requestLegalAcceptances,
  type LegalAcceptance,
  type LegalAcceptanceAccessInput,
  type LegalAcceptancesPage,
} from './api';

const formatter = new Intl.DateTimeFormat('es-MX', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  timeZoneName: 'short',
});
function instant(value: string) {
  return (
    <time dateTime={value} title={value}>
      {formatter.format(new Date(value))}
    </time>
  );
}

function AcceptanceDetail({ item, onClose }: { item: LegalAcceptance; onClose: () => void }) {
  return (
    <Drawer title="Detalle de aceptación legal" onClose={onClose}>
      <dl className="dl">
        <dt>Identificador de aceptación</dt>
        <dd>{item.id}</dd>
        <dt>Fecha y hora</dt>
        <dd>{instant(item.aceptadaEn)}</dd>
        <dt>Instante original UTC</dt>
        <dd>{item.aceptadaEn}</dd>
        <dt>IP registrada</dt>
        <dd>{item.ip ?? 'IP depurada conforme a retención'}</dd>
        <dt>Términos y condiciones</dt>
        <dd>
          <Link to={`/documentos-legales/${item.terminos.id}`}>
            Versión {item.terminos.version}
          </Link>
        </dd>
        <dt>Publicación de los términos</dt>
        <dd>{instant(item.terminos.publicadoEn)}</dd>
        <dt>Huella SHA-256 de los términos</dt>
        <dd>{item.terminos.sha256}</dd>
        <dt>Aviso de privacidad</dt>
        <dd>
          <Link to={`/documentos-legales/${item.aviso.id}`}>Versión {item.aviso.version}</Link>
        </dd>
        <dt>Publicación del aviso</dt>
        <dd>{instant(item.aviso.publicadoEn)}</dd>
        <dt>Huella SHA-256 del aviso</dt>
        <dd>{item.aviso.sha256}</dd>
        <dt>Aceptó los términos</dt>
        <dd>{item.aceptaTerminos ? 'Sí' : 'No'}</dd>
        <dt>Reconoció la presentación del aviso</dt>
        <dd>{item.reconoceAvisoPresentado ? 'Sí' : 'No'}</dd>
      </dl>
      <p>El reconocimiento de presentación no acredita la lectura íntegra del aviso.</p>
      <h3>Finalidades consentidas en esta aceptación</h3>
      <ul>
        {item.finalidades.map((p) => (
          <li key={p.codigo}>
            <strong>{p.codigo}</strong>: {p.descripcion}
          </li>
        ))}
      </ul>
    </Drawer>
  );
}

export function LegalAcceptances({ playerId }: { playerId: string }) {
  const [privacyId, setPrivacyId] = useState('');
  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState<
    (LegalAcceptancesPage & { context: LegalAcceptanceAccessInput }) | null
  >(null);
  const [selected, setSelected] = useState<LegalAcceptance | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // Sensitive results stay in this tab's local state, never in the query/mutation cache.
  const access = useAdminMutation<LegalAcceptanceAccessInput, void>({
    request: async (input, { idempotencyKey }) => {
      const page = await requestLegalAcceptances(playerId, input, idempotencyKey);
      if (!alive.current) return;
      setHistory((current) => ({
        ...page,
        items: input.cursor && current ? [...current.items, ...page.items] : page.items,
        context: {
          motivo: input.motivo,
          solicitudPrivacidadId: input.solicitudPrivacidadId,
          limit: input.limit,
        },
      }));
    },
  });

  const loadMore = () => {
    if (!history?.nextCursor || access.isPending) return;
    void access
      .mutateAsync({ ...history.context, cursor: history.nextCursor })
      .catch(() => undefined);
  };

  return (
    <div className="stack">
      <Notice tone="warning" title="Consulta de evidencia legal">
        Este historial incluye IP registradas. Consultarlo exige un motivo, una confirmación
        reciente de tu identidad y queda registrado a tu nombre. Se oculta al salir de esta pestaña.
      </Notice>
      {history ? (
        <>
          <section className="panel" aria-labelledby="historial-legal">
            <h2 id="historial-legal">Historial de aceptaciones legales</h2>
            <p>
              De la más reciente a la más antigua. Los enlaces abren las versiones históricas de
              cada aceptación.
            </p>
            {history.items.length ? (
              <DataTable
                caption="Aceptaciones legales del jugador"
                rows={history.items}
                rowKey={(item) => item.id}
                columns={[
                  { id: 'fecha', header: 'Fecha y hora', cell: (item) => instant(item.aceptadaEn) },
                  {
                    id: 'terminos',
                    header: 'Términos y condiciones',
                    cell: (item) => (
                      <Link to={`/documentos-legales/${item.terminos.id}`}>
                        Versión {item.terminos.version}
                      </Link>
                    ),
                  },
                  {
                    id: 'aviso',
                    header: 'Aviso de privacidad',
                    cell: (item) => (
                      <Link to={`/documentos-legales/${item.aviso.id}`}>
                        Versión {item.aviso.version}
                      </Link>
                    ),
                  },
                  {
                    id: 'ip',
                    header: 'IP registrada',
                    cell: (item) => item.ip ?? 'IP depurada conforme a retención',
                  },
                  {
                    id: 'detalle',
                    header: 'Detalle',
                    cell: (item) => (
                      <button
                        type="button"
                        className="button button--secondary"
                        onClick={() => setSelected(item)}
                      >
                        Ver detalle
                        <span className="visually-hidden">
                          {' '}
                          de la aceptación del {instant(item.aceptadaEn)}
                        </span>
                      </button>
                    ),
                  },
                ]}
              />
            ) : (
              <EmptyState title="Sin aceptaciones registradas">
                <p>No se encontraron aceptaciones legales para este jugador.</p>
              </EmptyState>
            )}
            {access.description ? (
              <ErrorNotice error={access.description} onRetry={loadMore} />
            ) : null}
            <LoadMore
              hasMore={Boolean(history.nextCursor)}
              isLoading={access.isPending}
              label="Cargar más aceptaciones"
              count={history.items.length}
              onLoadMore={loadMore}
            />
          </section>
          <button
            type="button"
            className="button button--secondary"
            disabled={access.isPending}
            onClick={() => {
              setSelected(null);
              setHistory(null);
              access.reset();
              setPrivacyId('');
            }}
          >
            Ocultar historial
          </button>
        </>
      ) : (
        <section className="panel" aria-labelledby="consultar-aceptaciones">
          <h2 id="consultar-aceptaciones">Aceptaciones legales</h2>
          <TextField
            label="Solicitud de privacidad relacionada (opcional)"
            hint="Identificador de una solicitud del mismo titular, si corresponde."
            value={privacyId}
            onChange={(event) => setPrivacyId(event.target.value)}
          />
          <button type="button" className="button" onClick={() => setOpen(true)}>
            Consultar aceptaciones legales
          </button>
        </section>
      )}
      {open ? (
        <ConfirmDialog
          title="Consultar aceptaciones legales"
          description="Indica la necesidad concreta de consultar las versiones aceptadas y la IP registrada del jugador."
          confirmLabel="Consultar historial"
          requireReason
          onConfirm={(motivo) =>
            access.mutateAsync({
              motivo,
              solicitudPrivacidadId: privacyId.trim() || null,
              limit: 20,
            })
          }
          onClose={() => setOpen(false)}
        />
      ) : null}
      {selected ? <AcceptanceDetail item={selected} onClose={() => setSelected(null)} /> : null}
    </div>
  );
}
