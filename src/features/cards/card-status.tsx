import { StatusBadge } from '@/shared/ui/StatusBadge';
import type { AdminCard } from './api';

const labels: Record<
  AdminCard['estado'],
  { label: string; tone: 'neutral' | 'success' | 'warning' }
> = {
  BORRADOR: { label: 'Borrador', tone: 'neutral' },
  PUBLICADO: { label: 'Publicado', tone: 'success' },
  DESHABILITADO: { label: 'Deshabilitado', tone: 'warning' },
};

export function CardStatusBadge({ estado }: { estado: AdminCard['estado'] }) {
  const { label, tone } = labels[estado];
  return <StatusBadge label={label} tone={tone} />;
}
