import { Fragment, useId, useRef, useState } from 'react';
import pose from '@/assets/brand/jaguar-pose.png';
import { useDialogFocus } from '@/shared/a11y/use-dialog-focus';
import { planServerIssues } from '@/shared/forms/server-paths';
import { describeError, type ErrorDescription } from '@/shared/http/describe-error';
import { ErrorNotice } from './ErrorNotice';
import { joinIds } from './field-description';

export const REASON_MIN = 10;
export const REASON_MAX = 500;

type ConfirmDialogProps = {
  title: string;
  description: string;
  confirmLabel: string;
  requireReason?: boolean;
  reasonLabel?: string;
  tone?: 'default' | 'danger';
  summary?: { label: string; value: string }[];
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
  summary,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const titleId = useId();
  const descriptionId = useId();
  const reasonId = useId();
  const reasonErrorId = useId();
  const reasonHintId = useId();
  const reasonRef = useRef<HTMLTextAreaElement | null>(null);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<ErrorDescription | null>(null);

  useDialogFocus(dialogRef, { initialFocus: requireReason ? reasonRef : cancelRef });

  const rejectReason = (message: string) => {
    setReasonError(message);
    reasonRef.current?.focus();
  };

  const submit = async () => {
    if (pending) return;
    const trimmed = reason.trim();
    if (requireReason && (trimmed.length < REASON_MIN || trimmed.length > REASON_MAX)) {
      rejectReason(`Escribe entre ${REASON_MIN} y ${REASON_MAX} caracteres.`);
      return;
    }
    setReasonError(null);
    setFailure(null);
    setPending(true);
    try {
      await onConfirm(trimmed);
      onClose();
    } catch (error) {
      const description = describeError(error);
      const plan = planServerIssues(description.fieldIssues, requireReason ? ['motivo'] : []);
      const rejected = plan.matched[0];
      if (rejected) rejectReason(rejected.message);
      const rest = { ...description, fieldIssues: plan.unmatched };
      setFailure(rejected && plan.unmatched.length === 0 ? null : rest);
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
      {summary && summary.length > 0 ? (
        <dl className="dl dialog__summary">
          {summary.map((entry) => (
            <Fragment key={entry.label}>
              <dt>{entry.label}</dt>
              <dd>{entry.value}</dd>
            </Fragment>
          ))}
        </dl>
      ) : null}
      {failure ? <ErrorNotice error={failure} /> : null}
      {requireReason ? (
        <div className="field">
          <label className="field__label" htmlFor={reasonId}>
            {reasonLabel}
          </label>
          <span id={reasonHintId} className="field__hint">
            Entre {REASON_MIN} y {REASON_MAX} caracteres. Queda registrado en la auditoría.
          </span>
          <textarea
            id={reasonId}
            ref={reasonRef}
            className="field__control field__control--area"
            rows={4}
            value={reason}
            maxLength={REASON_MAX}
            onChange={(event) => {
              setReason(event.target.value);
              if (reasonError) setReasonError(null);
            }}
            aria-invalid={reasonError ? true : undefined}
            aria-describedby={joinIds(reasonHintId, reasonError && reasonErrorId)}
          />
          {reasonError ? (
            <span id={reasonErrorId} className="field__error">
              {reasonError}
            </span>
          ) : null}
        </div>
      ) : null}
      <p role="status" className="visually-hidden">
        {pending ? 'Procesando la operación…' : ''}
      </p>
      <div className="dialog__actions">
        <button
          ref={cancelRef}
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
          aria-disabled={pending}
        >
          {pending ? 'Procesando…' : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
