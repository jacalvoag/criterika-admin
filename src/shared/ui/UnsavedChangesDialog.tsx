import type { Blocker } from 'react-router-dom';
import { ConfirmDialog } from './ConfirmDialog';

type UnsavedChangesDialogProps = {
  blocker: Blocker;
};

export function UnsavedChangesDialog({ blocker }: UnsavedChangesDialogProps) {
  if (blocker.state !== 'blocked') return null;
  return (
    <ConfirmDialog
      title="Hay cambios sin guardar"
      description="Si sales ahora perderás los cambios que no has guardado."
      confirmLabel="Salir sin guardar"
      tone="danger"
      onConfirm={async () => blocker.proceed()}
      onClose={() => blocker.reset()}
    />
  );
}
