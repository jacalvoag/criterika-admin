import { StatusBadge } from '@/shared/ui/StatusBadge';
import type { PrivacyRequestState, PrivacyRequestType } from './api';

export const typeLabels: Record<PrivacyRequestType, string> = {
  ACCESO: 'Acceso',
  RECTIFICACION: 'Rectificación',
  CANCELACION: 'Cancelación',
  OPOSICION: 'Oposición',
  REVOCACION: 'Revocación',
};

export const stateLabels: Record<PrivacyRequestState, string> = {
  RECIBIDA: 'Recibida',
  VERIFICANDO_IDENTIDAD: 'Verificando identidad',
  EN_REVISION: 'En revisión',
  RESUELTA: 'Resuelta',
  EN_EJECUCION: 'En ejecución',
  COMPLETADA: 'Completada',
};

export function PrivacyStateBadge({ estado }: { estado: PrivacyRequestState }) {
  return (
    <StatusBadge
      label={stateLabels[estado]}
      tone={estado === 'COMPLETADA' ? 'success' : estado === 'RECIBIDA' ? 'neutral' : 'warning'}
    />
  );
}

export const typeOptions = [
  { value: '', label: 'Todos los tipos' },
  ...(Object.keys(typeLabels) as PrivacyRequestType[]).map((value) => ({
    value,
    label: typeLabels[value],
  })),
];

export const stateOptions = [
  { value: '', label: 'Todos los estados' },
  ...(Object.keys(stateLabels) as PrivacyRequestState[]).map((value) => ({
    value,
    label: stateLabels[value],
  })),
];
