import type { Schema } from '@/api/types';
import { ifMatchFor } from '@/shared/api/versioning';
import { apiRequest } from '@/shared/http/client';

export type AdminCard = Schema<'AdminCard'>;
export type CardInput = Schema<'CardInput'>;
export type CardAction = 'publish' | 'disable' | 'enable';
export type StageAction = 'disable' | 'enable';

export const cardKeys = {
  byUnit: (unitId: string) => ['admin', 'cards', 'unit', unitId] as const,
  detail: (cardId: string) => ['admin', 'cards', 'detail', cardId] as const,
};

export async function saveCard(
  unitId: string,
  unitVersion: number,
  input: CardInput,
  idempotencyKey: string,
) {
  const response = await apiRequest<AdminCard>({
    path: `/admin/units/${encodeURIComponent(unitId)}/card`,
    method: 'PUT',
    body: input,
    idempotencyKey,
    ifMatch: ifMatchFor(unitVersion),
  });
  return response.data;
}

export async function runCardAction(
  cardId: string,
  action: CardAction,
  version: number,
  motivo: string,
  idempotencyKey: string,
) {
  const response = await apiRequest<AdminCard>({
    path: `/admin/cards/${encodeURIComponent(cardId)}/${action}`,
    method: 'POST',
    body: { motivo },
    idempotencyKey,
    ifMatch: ifMatchFor(version),
  });
  return response.data;
}

export async function runStageAction(
  cardId: string,
  stage: number,
  action: StageAction,
  version: number,
  motivo: string,
  idempotencyKey: string,
) {
  const response = await apiRequest<AdminCard>({
    path: `/admin/cards/${encodeURIComponent(cardId)}/evolutions/${stage}/${action}`,
    method: 'POST',
    body: { motivo },
    idempotencyKey,
    ifMatch: ifMatchFor(version),
  });
  return response.data;
}

export function buildCardInput(
  card: AdminCard,
  overrides: {
    nombre?: string;
    descripcion?: string;
    imagenBaseMediaId?: string | null;
    evoluciones?: { etapa: number; imagenMediaId: string | null }[];
  } = {},
): CardInput {
  const stages = overrides.evoluciones ?? card.evoluciones;
  return {
    nombre: overrides.nombre ?? card.nombre,
    descripcion: overrides.descripcion ?? card.descripcion,
    imagenBaseMediaId:
      overrides.imagenBaseMediaId === undefined
        ? card.imagenBaseMediaId
        : overrides.imagenBaseMediaId,
    evoluciones: stages.flatMap((stage) =>
      stage.imagenMediaId
        ? [{ etapa: stage.etapa as 1 | 2 | 3, imagenMediaId: stage.imagenMediaId }]
        : [],
    ),
  };
}
