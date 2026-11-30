import type { Schema } from '@/api/types';
import { ifMatchFor } from '@/shared/api/versioning';
import { apiRequest } from '@/shared/http/client';
import type { ActivityInput } from './activity-form';

export type AdminActivity = Schema<'AdminActivity'>;
export type BoardGeneration = Schema<'BoardGeneration'>;

export const activityKeys = {
  detail: (activityId: string) => ['admin', 'activities', 'detail', activityId] as const,
};

const activityPath = (activityId: string) => `/admin/activities/${encodeURIComponent(activityId)}`;

export async function createActivity(
  levelId: string,
  levelVersion: number,
  input: ActivityInput,
  idempotencyKey: string,
) {
  const response = await apiRequest<AdminActivity>({
    path: `/admin/levels/${encodeURIComponent(levelId)}/activities`,
    method: 'POST',
    body: input,
    idempotencyKey,
    ifMatch: ifMatchFor(levelVersion),
  });
  return response.data;
}

export async function updateActivity(
  activityId: string,
  version: number,
  patch: Schema<'ActivityUpdate'>,
  idempotencyKey: string,
) {
  const response = await apiRequest<AdminActivity>({
    path: activityPath(activityId),
    method: 'PATCH',
    body: patch,
    idempotencyKey,
    ifMatch: ifMatchFor(version),
  });
  return response.data;
}

export async function removeActivity(activityId: string, version: number, idempotencyKey: string) {
  await apiRequest({
    path: activityPath(activityId),
    method: 'DELETE',
    idempotencyKey,
    ifMatch: ifMatchFor(version),
  });
}

export async function generateBoard(activityId: string, version: number, idempotencyKey: string) {
  const response = await apiRequest<BoardGeneration>({
    path: `${activityPath(activityId)}/board-generations`,
    method: 'POST',
    idempotencyKey,
    ifMatch: ifMatchFor(version),
  });
  return response.data;
}

export async function approveBoard(
  activityId: string,
  version: number,
  generationId: string,
  idempotencyKey: string,
) {
  const response = await apiRequest<AdminActivity>({
    path: `${activityPath(activityId)}/board-approval`,
    method: 'POST',
    body: { generacionId: generationId },
    idempotencyKey,
    ifMatch: ifMatchFor(version),
  });
  return response.data;
}
