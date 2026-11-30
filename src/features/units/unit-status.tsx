import type { AdminUnit } from './api';
import { StatusBadge } from '@/shared/ui/StatusBadge';

const labels: Record<
  AdminUnit['estado'],
  { label: string; tone: 'neutral' | 'success' | 'warning' }
> = {
  BORRADOR: { label: 'Borrador', tone: 'neutral' },
  PUBLICADO: { label: 'Publicado', tone: 'success' },
  DESHABILITADO: { label: 'Deshabilitado', tone: 'warning' },
};

export function UnitStatusBadge({ estado }: { estado: AdminUnit['estado'] }) {
  const { label, tone } = labels[estado];
  return <StatusBadge label={label} tone={tone} />;
}
