import type { Schema } from '@/api/types';
import { ifMatchFor } from '@/shared/api/versioning';
import { apiRequest } from '@/shared/http/client';

export type AdminUnit = Schema<'AdminUnit'>;
export type AdminUnits = Schema<'AdminUnits'>;
export type UnitInput = Schema<'UnitInput'>;
export type UnitAction = 'publish' | 'disable' | 'enable';

export const unitKeys = {
  list: ['admin', 'units'] as const,
  detail: (unitId: string) => ['admin', 'units', 'detail', unitId] as const,
};

export async function createUnit(input: UnitInput, idempotencyKey: string) {
  const response = await apiRequest<AdminUnit>({
    path: '/admin/units',
    method: 'POST',
    body: input,
    idempotencyKey,
  });
  return response.data;
}

export async function updateUnit(
  unitId: string,
  version: number,
  patch: Schema<'UnitUpdate'>,
  idempotencyKey: string,
) {
  const response = await apiRequest<AdminUnit>({
    path: `/admin/units/${encodeURIComponent(unitId)}`,
    method: 'PATCH',
    body: patch,
    idempotencyKey,
    ifMatch: ifMatchFor(version),
  });
  return response.data;
}

export async function runUnitAction(
  unitId: string,
  action: UnitAction,
  version: number,
  motivo: string,
  idempotencyKey: string,
) {
  const response = await apiRequest<AdminUnit>({
    path: `/admin/units/${encodeURIComponent(unitId)}/${action}`,
    method: 'POST',
    body: { motivo },
    idempotencyKey,
    ifMatch: ifMatchFor(version),
  });
  return response.data;
}

export async function deleteUnit(unitId: string, version: number, idempotencyKey: string) {
  await apiRequest({
    path: `/admin/units/${encodeURIComponent(unitId)}`,
    method: 'DELETE',
    idempotencyKey,
    ifMatch: ifMatchFor(version),
  });
}

export async function reorderUnits(
  orderedIds: string[],
  catalogVersion: number,
  idempotencyKey: string,
) {
  const response = await apiRequest<AdminUnits>({
    path: '/admin/units/order',
    method: 'POST',
    body: { idsOrdenados: orderedIds },
    idempotencyKey,
    ifMatch: ifMatchFor(catalogVersion),
  });
  return response.data;
}
