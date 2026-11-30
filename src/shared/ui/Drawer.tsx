import { useEffect, useId, useRef, type ReactNode } from 'react';

type DrawerProps = {
  title: string;
  onClose: () => void;
  children: ReactNode;
};

export function Drawer({ title, onClose, children }: DrawerProps) {
  const ref = useRef<HTMLDialogElement | null>(null);
  const returnFocus = useRef<HTMLElement | null>(
    document.activeElement instanceof HTMLElement ? document.activeElement : null,
  );
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    const target = returnFocus.current;
    return () => target?.focus();
  }, []);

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
        <button type="button" className="button button--secondary" onClick={onClose}>
          Cerrar
        </button>
      </div>
      {children}
    </dialog>
  );
}
