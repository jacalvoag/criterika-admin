const instantFormatter = new Intl.DateTimeFormat('es-MX', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZoneName: 'short',
});

export function formatInstant(iso: string | null | undefined): string {
  if (!iso) return 'Sin fecha';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? 'Fecha no válida' : instantFormatter.format(date);
}

export function toInstant(localValue: string): string {
  return new Date(localValue).toISOString();
}
