import { useEffect, useState, type RefObject } from 'react';

type DialogFocusOptions = {
  initialFocus?: RefObject<HTMLElement | null>;
};

function mainRegion(): HTMLElement | null {
  return document.querySelector<HTMLElement>('main');
}

function focusable(element: HTMLElement | null): boolean {
  return element !== null && element.isConnected;
}

export function useDialogFocus(
  dialogRef: RefObject<HTMLDialogElement | null>,
  { initialFocus }: DialogFocusOptions = {},
) {
  const [origin] = useState(() => {
    const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return {
      opener: active,
      region: active?.closest<HTMLElement>('section[aria-labelledby]') ?? null,
    };
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    initialFocus?.current?.focus();
    const { opener: target, region } = origin;
    return () => {
      if (focusable(target)) {
        target?.focus();
        return;
      }
      const labelledBy = region?.getAttribute('aria-labelledby');
      const heading = labelledBy ? document.getElementById(labelledBy) : null;
      const destination = focusable(heading) ? heading : mainRegion();
      if (!destination) return;
      if (!destination.hasAttribute('tabindex')) destination.setAttribute('tabindex', '-1');
      destination.focus();
    };
  }, [dialogRef, initialFocus, origin]);
}
