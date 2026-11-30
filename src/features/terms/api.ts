import type { Schema } from '@/api/types';
import { ifMatchFor } from '@/shared/api/versioning';
import { apiRequest } from '@/shared/http/client';

export type AdminTerm = Schema<'AdminTerm'>;
export type AdminTerms = Schema<'AdminTerms'>;
export type TermInput = Schema<'TermInput'>;
export type TermAction = 'publish' | 'disable' | 'enable';

export const termKeys = {
  list: ['admin', 'terms'] as const,
  detail: (termId: string) => ['admin', 'terms', 'detail', termId] as const,
};

export async function createTerm(input: TermInput, idempotencyKey: string) {
  const response = await apiRequest<AdminTerm>({
    path: '/admin/terms',
    method: 'POST',
    body: input,
    idempotencyKey,
  });
  return response.data;
}

export async function updateTerm(
  termId: string,
  version: number,
  patch: Schema<'TermUpdate'>,
  idempotencyKey: string,
) {
  const response = await apiRequest<AdminTerm>({
    path: `/admin/terms/${encodeURIComponent(termId)}`,
    method: 'PATCH',
    body: patch,
    idempotencyKey,
    ifMatch: ifMatchFor(version),
  });
  return response.data;
}

export async function runTermAction(
  termId: string,
  action: TermAction,
  version: number,
  motivo: string,
  idempotencyKey: string,
) {
  const response = await apiRequest<AdminTerm>({
    path: `/admin/terms/${encodeURIComponent(termId)}/${action}`,
    method: 'POST',
    body: { motivo },
    idempotencyKey,
    ifMatch: ifMatchFor(version),
  });
  return response.data;
}

export async function deleteTerm(termId: string, version: number, idempotencyKey: string) {
  await apiRequest({
    path: `/admin/terms/${encodeURIComponent(termId)}`,
    method: 'DELETE',
    idempotencyKey,
    ifMatch: ifMatchFor(version),
  });
}
