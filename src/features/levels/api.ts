import type { Schema } from '@/api/types';
import { ifMatchFor } from '@/shared/api/versioning';
import { apiRequest } from '@/shared/http/client';

export type AdminLevel = Schema<'AdminLevel'>;
export type AdminLevels = Schema<'AdminLevels'>;
export type AdminActivity = Schema<'AdminActivity'>;
export type AdminActivities = Schema<'AdminActivities'>;
export type LevelInput = Schema<'LevelInput'>;
export type LevelUpdate = Schema<'LevelUpdate'>;
export type LevelAction = 'publish' | 'disable' | 'enable';

export const levelKeys = {
  byUnit: (unitId: string) => ['admin', 'levels', 'unit', unitId] as const,
  detail: (levelId: string) => ['admin', 'levels', 'detail', levelId] as const,
  activities: (levelId: string) => ['admin', 'levels', 'activities', levelId] as const,
};

const unitPath = (unitId: string) => `/admin/units/${encodeURIComponent(unitId)}/levels`;
const levelPath = (levelId: string) => `/admin/levels/${encodeURIComponent(levelId)}`;

export async function createLevel(
  unitId: string,
  unitVersion: number,
  input: LevelInput,
  idempotencyKey: string,
) {
  const response = await apiRequest<AdminLevel>({
    path: unitPath(unitId),
    method: 'POST',
    body: input,
    idempotencyKey,
    ifMatch: ifMatchFor(unitVersion),
  });
  return response.data;
}

export async function reorderLevels(
  unitId: string,
  unitVersion: number,
  orderedIds: string[],
  idempotencyKey: string,
) {
  const response = await apiRequest<AdminLevels>({
    path: `${unitPath(unitId)}/order`,
    method: 'POST',
    body: { idsOrdenados: orderedIds },
    idempotencyKey,
    ifMatch: ifMatchFor(unitVersion),
  });
  return response.data;
}

export async function updateLevel(
  levelId: string,
  version: number,
  patch: LevelUpdate,
  idempotencyKey: string,
) {
  const response = await apiRequest<AdminLevel>({
    path: levelPath(levelId),
    method: 'PATCH',
    body: patch,
    idempotencyKey,
    ifMatch: ifMatchFor(version),
  });
  return response.data;
}

export async function runLevelAction(
  levelId: string,
  action: LevelAction,
  version: number,
  motivo: string,
  idempotencyKey: string,
) {
  const response = await apiRequest<AdminLevel>({
    path: `${levelPath(levelId)}/${action}`,
    method: 'POST',
    body: { motivo },
    idempotencyKey,
    ifMatch: ifMatchFor(version),
  });
  return response.data;
}

export async function deleteLevel(levelId: string, version: number, idempotencyKey: string) {
  await apiRequest({
    path: levelPath(levelId),
    method: 'DELETE',
    idempotencyKey,
    ifMatch: ifMatchFor(version),
  });
}

export async function reorderActivities(
  levelId: string,
  version: number,
  orderedIds: string[],
  idempotencyKey: string,
) {
  const response = await apiRequest<AdminActivities>({
    path: `${levelPath(levelId)}/activities/order`,
    method: 'POST',
    body: { idsOrdenados: orderedIds },
    idempotencyKey,
    ifMatch: ifMatchFor(version),
  });
  return response.data;
}
