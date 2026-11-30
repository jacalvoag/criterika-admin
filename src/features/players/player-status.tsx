import { StatusBadge } from '@/shared/ui/StatusBadge';
import type { AccountStatus } from './api';

export const accountStatusLabels: Record<AccountStatus, string> = {
  ACTIVA: 'Activa',
  SUSPENDIDA: 'Suspendida',
  BLOQUEADA: 'Bloqueada',
  RESTRINGIDA: 'Restringida',
  CANCELACION_EN_PROCESO: 'Cancelación en proceso',
};

const tones: Record<AccountStatus, 'neutral' | 'success' | 'warning' | 'danger'> = {
  ACTIVA: 'success',
  SUSPENDIDA: 'warning',
  BLOQUEADA: 'danger',
  RESTRINGIDA: 'warning',
  CANCELACION_EN_PROCESO: 'neutral',
};

export function AccountStatusBadge({ estado }: { estado: AccountStatus }) {
  return <StatusBadge label={accountStatusLabels[estado]} tone={tones[estado]} />;
}

export const accountStatusOptions = [
  { value: '', label: 'Todos los estados' },
  ...(Object.keys(accountStatusLabels) as AccountStatus[]).map((value) => ({
    value,
    label: accountStatusLabels[value],
  })),
];
