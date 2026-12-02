import type { Schema } from '@/api/types';
import { apiRequest } from '@/shared/http/client';

export type PlayerSummary = Schema<'PlayerSummary'>;
export type AdminPlayer = Schema<'AdminPlayer'>;
export type GemMovement = Schema<'GemMovement'>;
export type UserProfile = Schema<'UserProfile'>;
export type AccountStatus = Schema<'AccountStatus'>;
export type AdjustmentKind = 'gem' | 'xp' | 'life';

export const playerKeys = {
  list: ['admin', 'players'] as const,
  detail: (playerId: string) => ['admin', 'players', 'detail', playerId] as const,
  movements: (playerId: string) => ['admin', 'players', 'movements', playerId] as const,
};

const playerPath = (playerId: string) => `/admin/players/${encodeURIComponent(playerId)}`;

export async function requestPersonalData(
  playerId: string,
  input: { motivo: string; solicitudPrivacidadId: string | null },
  idempotencyKey: string,
) {
  const response = await apiRequest<UserProfile>({
    path: `${playerPath(playerId)}/personal-data-accesses`,
    method: 'POST',
    body: input,
    idempotencyKey,
  });
  return response.data;
}

export async function adjustBalance(
  playerId: string,
  kind: AdjustmentKind,
  input: { cantidad: number; motivo: string; casoRevisionId: string | null },
  idempotencyKey: string,
) {
  const response = await apiRequest<Schema<'Adjustment'>>({
    path: `${playerPath(playerId)}/${kind}-adjustments`,
    method: 'POST',
    body: input,
    idempotencyKey,
  });
  return response.data;
}

export async function correctProgress(
  playerId: string,
  input: { intentoAprobadoId: string; motivo: string },
  idempotencyKey: string,
) {
  const response = await apiRequest<Schema<'ProgressCorrection'>>({
    path: `${playerPath(playerId)}/progress-corrections`,
    method: 'POST',
    body: input,
    idempotencyKey,
  });
  return response.data;
}

export type LegalAcceptance = Schema<'AdminLegalAcceptance'>;
export type LegalAcceptancesPage = Schema<'AdminLegalAcceptances'>;
export type LegalAcceptanceAccessInput = Schema<'LegalAcceptanceAccessInput'>;

export async function requestLegalAcceptances(
  playerId: string,
  input: LegalAcceptanceAccessInput,
  idempotencyKey: string,
) {
  const response = await apiRequest<LegalAcceptancesPage>({
    path: `${playerPath(playerId)}/legal-acceptance-accesses`,
    method: 'POST',
    body: input,
    idempotencyKey,
  });
  return response.data;
}
