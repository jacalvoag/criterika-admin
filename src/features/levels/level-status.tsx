import { StatusBadge } from '@/shared/ui/StatusBadge';
import type { AdminLevel } from './api';

const labels: Record<
  AdminLevel['estado'],
  { label: string; tone: 'neutral' | 'success' | 'warning' }
> = {
  BORRADOR: { label: 'Borrador', tone: 'neutral' },
  PUBLICADO: { label: 'Publicado', tone: 'success' },
  DESHABILITADO: { label: 'Deshabilitado', tone: 'warning' },
};

export function LevelStatusBadge({ estado }: { estado: AdminLevel['estado'] }) {
  const { label, tone } = labels[estado];
  return <StatusBadge label={label} tone={tone} />;
}

export function levelTypeLabel(tipo: AdminLevel['tipo']) {
  return tipo === 'FINAL_UNIDAD' ? 'Final de unidad' : 'Normal';
}
