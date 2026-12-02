import { useEffect, useId, useRef, useState } from 'react';
import pose from '@/assets/brand/jaguar-pose.png';
import { describeError } from '@/shared/http/describe-error';
import { ErrorNotice } from './ErrorNotice';

export const REASON_MIN = 10;
export const REASON_MAX = 500;

type ConfirmDialogProps = {
  title: string;
  description: string;
  confirmLabel: string;
  requireReason?: boolean;
  reasonLabel?: string;
  tone?: 'default' | 'danger';
  onConfirm: (reason: string) => Promise<unknown>;
  onClose: () => void;
};

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  requireReason = false,
  reasonLabel = 'Motivo',
  tone = 'default',
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const returnFocus = useRef<HTMLElement | null>(
    document.activeElement instanceof HTMLElement ? document.activeElement : null,
  );
  const titleId = useId();
  const descriptionId = useId();
  const reasonId = useId();
  const reasonErrorId = useId();
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<unknown>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    const target = returnFocus.current;
    return () => target?.focus();
  }, []);

  const submit = async () => {
    const trimmed = reason.trim();
    if (requireReason && (trimmed.length < REASON_MIN || trimmed.length > REASON_MAX)) {
      setReasonError(`Escribe entre ${REASON_MIN} y ${REASON_MAX} caracteres.`);
      return;
    }
    setReasonError(null);
    setFailure(null);
    setPending(true);
    try {
      await onConfirm(trimmed);
      onClose();
    } catch (error) {
      setFailure(error);
    } finally {
      setPending(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="dialog dialog--confirm"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onClose();
      }}
    >
      <img className="dialog__mascot" src={pose} alt="" width={104} height={104} />
      <h2 id={titleId}>{title}</h2>
      <p id={descriptionId}>{description}</p>
      {failure ? <ErrorNotice error={describeError(failure)} /> : null}
      {requireReason ? (
        <div className="field">
          <label className="field__label" htmlFor={reasonId}>
            {reasonLabel}
          </label>
          <span className="field__hint">
            Entre {REASON_MIN} y {REASON_MAX} caracteres. Queda registrado en la auditoría.
          </span>
          <textarea
            id={reasonId}
            className="field__control field__control--area"
            rows={4}
            value={reason}
            maxLength={REASON_MAX}
            onChange={(event) => setReason(event.target.value)}
            aria-invalid={reasonError ? true : undefined}
            aria-describedby={reasonError ? reasonErrorId : undefined}
          />
          {reasonError ? (
            <span id={reasonErrorId} className="field__error">
              {reasonError}
            </span>
          ) : null}
        </div>
      ) : null}
      <div className="dialog__actions">
        <button
          type="button"
          className="button button--secondary"
          onClick={onClose}
          disabled={pending}
        >
          Cancelar
        </button>
        <button
          type="button"
          className={
            tone === 'danger' ? 'button button--pill button--danger' : 'button button--pill'
          }
          onClick={() => void submit()}
          disabled={pending}
        >
          {pending ? 'Procesando…' : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
