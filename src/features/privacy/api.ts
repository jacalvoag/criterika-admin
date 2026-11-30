import type { Schema } from '@/api/types';
import { ifMatchFor } from '@/shared/api/versioning';
import { apiRequest } from '@/shared/http/client';

export type AdminPrivacyRequest = Schema<'AdminPrivacyRequest'>;
export type PrivacyExecution = Schema<'PrivacyExecution'>;
export type PrivacyRequestType = Schema<'PrivacyRequestType'>;
export type PrivacyRequestState = Schema<'PrivacyRequestState'>;
export type PrivacyResolutionInput = Schema<'PrivacyResolution'>;
export type IdentityCheckInput = Schema<'IdentityCheckInput'>;
export type PrivacyExtensionInput = Schema<'PrivacyExtensionInput'>;

export const privacyKeys = {
  list: ['admin', 'privacy', 'requests'] as const,
  detail: (requestId: string) => ['admin', 'privacy', 'requests', 'detail', requestId] as const,
  execution: (executionId: string) => ['admin', 'privacy', 'executions', executionId] as const,
};

const requestPath = (requestId: string) =>
  `/admin/privacy/requests/${encodeURIComponent(requestId)}`;

async function post<T>(
  requestId: string,
  segment: string,
  version: number,
  body: unknown,
  idempotencyKey: string,
) {
  const response = await apiRequest<T>({
    path: `${requestPath(requestId)}/${segment}`,
    method: 'POST',
    body,
    idempotencyKey,
    ifMatch: ifMatchFor(version),
  });
  return response;
}

export async function registerIdentityCheck(
  requestId: string,
  version: number,
  input: IdentityCheckInput,
  idempotencyKey: string,
) {
  return (
    await post<AdminPrivacyRequest>(requestId, 'identity-checks', version, input, idempotencyKey)
  ).data;
}

export async function sendPrivacyMessage(
  requestId: string,
  version: number,
  mensaje: string,
  idempotencyKey: string,
) {
  return (await post<unknown>(requestId, 'messages', version, { mensaje }, idempotencyKey)).data;
}

export async function registerExtension(
  requestId: string,
  version: number,
  input: PrivacyExtensionInput,
  idempotencyKey: string,
) {
  return (await post<AdminPrivacyRequest>(requestId, 'extensions', version, input, idempotencyKey))
    .data;
}

export async function resolveRequest(
  requestId: string,
  version: number,
  input: PrivacyResolutionInput,
  idempotencyKey: string,
) {
  return (await post<AdminPrivacyRequest>(requestId, 'resolutions', version, input, idempotencyKey))
    .data;
}

export async function executeRequest(
  requestId: string,
  version: number,
  motivo: string,
  idempotencyKey: string,
) {
  const response = await post<unknown>(
    requestId,
    'executions',
    version,
    { motivo },
    idempotencyKey,
  );
  return { accepted: response.status === 202 };
}

export async function downloadExport(requestId: string): Promise<{ filename: string }> {
  const response = await apiRequest<Blob>({
    path: `${requestPath(requestId)}/export`,
    expect: 'blob',
  });
  const filename = `criterika-datos-${new Date().toISOString().slice(0, 10)}.json`;
  const url = URL.createObjectURL(response.data);
  try {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.rel = 'noopener';
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
  return { filename };
}
