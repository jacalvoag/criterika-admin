import type { z } from 'zod';
import { apiRequest, type ApiResponse } from '@/shared/http/client';
import { ContractError } from '@/shared/http/problem';
import {
  adminIdentitySchema,
  adminSessionSchema,
  challengeSchema,
  reauthenticationSchema,
  type AdminIdentity,
  type AdminSession,
  type CodeForm,
  type CredentialsForm,
  type Reauthentication,
} from './schemas';

function parse<T extends z.ZodType>(
  operation: string,
  schema: T,
  response: ApiResponse<unknown>,
): { data: z.infer<T>; serverDate: Date | null } {
  const result = schema.safeParse(response.data);
  if (!result.success) throw new ContractError(operation);
  return { data: result.data, serverDate: response.serverDate };
}

export async function createChallenge(credentials: CredentialsForm, idempotencyKey: string) {
  const response = await apiRequest<unknown>({
    path: '/admin/auth/challenges',
    method: 'POST',
    auth: 'none',
    idempotencyKey,
    body: { correo: credentials.correo, contrasena: credentials.contrasena },
  });
  return parse('POST /admin/auth/challenges', challengeSchema, response);
}

export async function resendChallenge(challengeId: string, idempotencyKey: string) {
  const response = await apiRequest<unknown>({
    path: `/admin/auth/challenges/${encodeURIComponent(challengeId)}/resend`,
    method: 'POST',
    auth: 'none',
    idempotencyKey,
  });
  return parse('POST /admin/auth/challenges/{challengeId}/resend', challengeSchema, response);
}

export async function verifyChallenge(
  challengeId: string,
  form: CodeForm,
  idempotencyKey: string,
): Promise<AdminSession> {
  const response = await apiRequest<unknown>({
    path: `/admin/auth/challenges/${encodeURIComponent(challengeId)}/verify`,
    method: 'POST',
    auth: 'none',
    withCredentials: true,
    idempotencyKey,
    body: { codigo: form.codigo },
  });
  return parse('POST /admin/auth/challenges/{challengeId}/verify', adminSessionSchema, response)
    .data;
}

export async function refreshSession(idempotencyKey: string): Promise<AdminSession> {
  const response = await apiRequest<unknown>({
    path: '/admin/auth/refresh',
    method: 'POST',
    auth: 'refresh-cookie',
    idempotencyKey,
  });
  return parse('POST /admin/auth/refresh', adminSessionSchema, response).data;
}

export async function logoutSession(idempotencyKey: string): Promise<void> {
  await apiRequest({
    path: '/admin/auth/logout',
    method: 'POST',
    auth: 'refresh-cookie',
    idempotencyKey,
  });
}

export async function fetchIdentity(): Promise<AdminIdentity> {
  const response = await apiRequest<unknown>({ path: '/admin/me' });
  return parse('GET /admin/me', adminIdentitySchema, response).data;
}

export async function confirmIdentity(
  password: string,
  idempotencyKey: string,
): Promise<Reauthentication> {
  const response = await apiRequest<unknown>({
    path: '/auth/reauthentications',
    method: 'POST',
    idempotencyKey,
    body: { contrasena: password },
  });
  return parse('POST /auth/reauthentications', reauthenticationSchema, response).data;
}
