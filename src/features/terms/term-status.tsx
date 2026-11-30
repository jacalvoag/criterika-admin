import { StatusBadge } from '@/shared/ui/StatusBadge';
import type { AdminTerm } from './api';

const labels: Record<
  AdminTerm['estado'],
  { label: string; tone: 'neutral' | 'success' | 'warning' }
> = {
  BORRADOR: { label: 'Borrador', tone: 'neutral' },
  PUBLICADO: { label: 'Publicado', tone: 'success' },
  DESHABILITADO: { label: 'Deshabilitado', tone: 'warning' },
};

export function TermStatusBadge({ estado }: { estado: AdminTerm['estado'] }) {
  const { label, tone } = labels[estado];
  return <StatusBadge label={label} tone={tone} />;
}
