import { useCallback, useEffect, useState } from 'react';
import { useStatusMessage } from '@/shared/a11y/use-status-message';

type Direction = 'up' | 'down';
type Pending =
  | { kind: 'move'; id: string; direction: Direction; tick: number }
  | { kind: 'enter'; tick: number }
  | { kind: 'leave'; tick: number };

const MOVE_ATTRIBUTE = 'data-move';
const START_ATTRIBUTE = 'data-reorder-start';

function moveControl(id: string, direction: Direction): HTMLButtonElement | null {
  return document.querySelector<HTMLButtonElement>(`[${MOVE_ATTRIBUTE}="${id}:${direction}"]`);
}

export function moveProps(id: string, direction: Direction) {
  return { [MOVE_ATTRIBUTE]: `${id}:${direction}` };
}

export const reorderStartProps = { [START_ATTRIBUTE]: '' };

export function useReorderFocus() {
  const [pending, setPending] = useState<Pending | null>(null);
  const [message, announce] = useStatusMessage();

  useEffect(() => {
    if (!pending) return;
    if (pending.kind === 'enter') {
      document.querySelector<HTMLButtonElement>(`[${MOVE_ATTRIBUTE}]:not(:disabled)`)?.focus();
      return;
    }
    if (pending.kind === 'leave') {
      document.querySelector<HTMLElement>(`[${START_ATTRIBUTE}]`)?.focus();
      return;
    }
    const preferred = moveControl(pending.id, pending.direction);
    const alternative = moveControl(pending.id, pending.direction === 'up' ? 'down' : 'up');
    const target = preferred && !preferred.disabled ? preferred : alternative;
    target?.focus();
  }, [pending]);

  const moved = useCallback(
    (id: string, direction: Direction, name: string, position: number, total: number) => {
      setPending((previous) => ({
        kind: 'move',
        id,
        direction,
        tick: (previous?.tick ?? 0) + 1,
      }));
      announce(`${name} ahora está en la posición ${position} de ${total}.`);
    },
    [announce],
  );
  const entered = useCallback(() => {
    setPending((previous) => ({ kind: 'enter', tick: (previous?.tick ?? 0) + 1 }));
    announce('Modo de reordenamiento activado.');
  }, [announce]);
  const left = useCallback(
    (text: string) => {
      setPending((previous) => ({ kind: 'leave', tick: (previous?.tick ?? 0) + 1 }));
      announce(text);
    },
    [announce],
  );

  return { message, moved, entered, left };
}
