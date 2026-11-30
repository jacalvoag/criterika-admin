import type { Schema } from '@/api/types';

export type AuditEvent = Schema<'AuditEvent'>;

export const auditKeys = {
  list: ['admin', 'audit', 'events'] as const,
  detail: (eventId: string) => ['admin', 'audit', 'events', 'detail', eventId] as const,
};
