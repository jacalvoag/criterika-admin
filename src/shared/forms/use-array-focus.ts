import { useCallback, useEffect, useState } from 'react';
import { useStatusMessage } from '@/shared/a11y/use-status-message';

type ArrayFocusLabels = {
  removed: (position: number, remaining: number) => string;
  added: (total: number) => string;
};

type Pending = { kind: 'remove'; index: number; id: number } | { kind: 'add'; id: number };

const FIELD =
  'input:not([type="hidden"]):not(:disabled), textarea:not(:disabled), select:not(:disabled)';

export function useArrayFocus(labels: ArrayFocusLabels) {
  const [list, setListElement] = useState<HTMLElement | null>(null);
  const [add, setAddElement] = useState<HTMLButtonElement | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [message, announce] = useStatusMessage();

  useEffect(() => {
    if (!pending) return;
    const rows = Array.from(list?.querySelectorAll<HTMLElement>('[data-array-row]') ?? []);
    if (pending.kind === 'add') {
      rows.at(-1)?.querySelector<HTMLElement>(FIELD)?.focus();
      return;
    }
    const target = rows[Math.min(pending.index, rows.length - 1)];
    const destination = target?.querySelector<HTMLElement>(FIELD) ?? add;
    destination?.focus();
  }, [pending, list, add]);

  const removed = useCallback(
    (index: number, remaining: number) => {
      setPending((previous) => ({ kind: 'remove', index, id: (previous?.id ?? 0) + 1 }));
      announce(labels.removed(index + 1, remaining));
    },
    [announce, labels],
  );
  const added = useCallback(
    (total: number) => {
      setPending((previous) => ({ kind: 'add', id: (previous?.id ?? 0) + 1 }));
      announce(labels.added(total));
    },
    [announce, labels],
  );

  return { setListElement, setAddElement, message, removed, added };
}
