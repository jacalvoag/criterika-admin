import type { Schema } from '@/api/types';
import { ifMatchFor } from '@/shared/api/versioning';
import { apiRequest } from '@/shared/http/client';

export type Sanction = Schema<'Sanction'>;
export type ReviewCase = Schema<'ReviewCase'>;
export type SanctionDraft =
  | { tipo: 'TEMPORAL'; duracionDias: 1 | 3 | 7; motivo: string }
  | { tipo: 'BLOQUEO'; motivo: string };
export type Resolution = Schema<'CaseResolutionInput'>;

export const moderationKeys = {
  sanctions: (playerId: string) => ['admin', 'sanctions', 'player', playerId] as const,
  sanction: (sanctionId: string) => ['admin', 'sanctions', 'detail', sanctionId] as const,
  cases: ['admin', 'review-cases'] as const,
  case: (caseId: string) => ['admin', 'review-cases', 'detail', caseId] as const,
};

export async function createSanction(
  playerId: string,
  input: SanctionDraft,
  idempotencyKey: string,
) {
  const response = await apiRequest<Sanction>({
    path: `/admin/players/${encodeURIComponent(playerId)}/sanctions`,
    method: 'POST',
    body: input,
    idempotencyKey,
  });
  return response.data;
}

export async function revokeSanction(
  sanctionId: string,
  version: number,
  motivo: string,
  idempotencyKey: string,
) {
  const response = await apiRequest<Sanction>({
    path: `/admin/sanctions/${encodeURIComponent(sanctionId)}/revocations`,
    method: 'POST',
    body: { motivo },
    idempotencyKey,
    ifMatch: ifMatchFor(version),
  });
  return response.data;
}

export async function resolveCase(
  caseId: string,
  version: number,
  input: Resolution,
  idempotencyKey: string,
) {
  const response = await apiRequest<ReviewCase>({
    path: `/admin/review-cases/${encodeURIComponent(caseId)}/resolutions`,
    method: 'POST',
    body: input,
    idempotencyKey,
    ifMatch: ifMatchFor(version),
  });
  return response.data;
}

export type SanctionState = 'VIGENTE' | 'LEVANTADA' | 'VENCIDA';

export function sanctionState(sanction: Sanction): SanctionState {
  if (sanction.vigente) return 'VIGENTE';
  return sanction.levantadaEn ? 'LEVANTADA' : 'VENCIDA';
}
