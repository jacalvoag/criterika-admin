import { useId, useRef, type ReactNode } from 'react';
import { useDialogFocus } from '@/shared/a11y/use-dialog-focus';

type DrawerProps = {
  title: string;
  onClose: () => void;
  children: ReactNode;
};

export function Drawer({ title, onClose, children }: DrawerProps) {
  const ref = useRef<HTMLDialogElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const titleId = useId();

  useDialogFocus(ref, { initialFocus: closeRef });

  return (
    <dialog
      ref={ref}
      className="dialog dialog--drawer"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="drawer__header">
        <h2 id={titleId}>{title}</h2>
        <button ref={closeRef} type="button" className="button button--secondary" onClick={onClose}>
          Cerrar
        </button>
      </div>
      {children}
    </dialog>
  );
}
