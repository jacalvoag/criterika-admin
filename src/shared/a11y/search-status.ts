export type SearchIntent = 'search' | 'clear' | null;

type SearchStatusInput = {
  intent: SearchIntent;
  isPending: boolean;
  count: number;
  hasMore: boolean;
  noun: { singular: string; plural: string };
};

export function searchStatus({ intent, isPending, count, hasMore, noun }: SearchStatusInput) {
  if (!intent || isPending) return '';
  const prefix = intent === 'clear' ? 'Filtros limpiados. ' : '';
  if (count === 0) {
    return intent === 'clear'
      ? `${prefix}No hay ${noun.plural}.`
      : `No hay ${noun.plural} que coincidan con la búsqueda.`;
  }
  const total = count === 1 ? `1 ${noun.singular}` : `${count} ${noun.plural}`;
  return `${prefix}${total} cargados${hasMore ? '. Hay más por cargar' : ''}.`;
}
