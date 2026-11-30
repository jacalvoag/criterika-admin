import type { Schema } from '@/api/types';
import { ifMatchFor } from '@/shared/api/versioning';
import { apiRequest } from '@/shared/http/client';

export type LegalDocument = Schema<'AdminLegalDocument'>;
export type LegalDocumentInput = Schema<'LegalDocumentInput'>;
export type LegalDocumentType = Schema<'LegalDocumentType'>;

export const legalKeys = {
  list: ['admin', 'legal', 'documents'] as const,
  detail: (documentId: string) => ['admin', 'legal', 'documents', 'detail', documentId] as const,
};

export async function createLegalDraft(input: LegalDocumentInput, idempotencyKey: string) {
  const response = await apiRequest<LegalDocument>({
    path: '/admin/legal/documents',
    method: 'POST',
    body: input,
    idempotencyKey,
  });
  return response.data;
}

export async function replaceLegalDraft(
  documentId: string,
  version: number,
  input: LegalDocumentInput,
  idempotencyKey: string,
) {
  const response = await apiRequest<LegalDocument>({
    path: `/admin/legal/documents/${encodeURIComponent(documentId)}`,
    method: 'PUT',
    body: input,
    idempotencyKey,
    ifMatch: ifMatchFor(version),
  });
  return response.data;
}

export async function publishLegalDocument(
  documentId: string,
  version: number,
  motivo: string,
  idempotencyKey: string,
) {
  const response = await apiRequest<LegalDocument>({
    path: `/admin/legal/documents/${encodeURIComponent(documentId)}/publish`,
    method: 'POST',
    body: { motivo },
    idempotencyKey,
    ifMatch: ifMatchFor(version),
  });
  return response.data;
}
