import { useEffect, useId, useRef, useState } from 'react';
import { useAdminMutation } from '@/shared/api/use-admin-mutation';
import { ErrorNotice } from '@/shared/ui/ErrorNotice';
import { joinIds } from '@/shared/ui/field-description';
import {
  deleteMedia,
  formatBytes,
  uploadMedia,
  validateLocalFile,
  type MediaInfo,
  type MediaUse,
} from './api';

type MediaFieldProps = {
  label: string;
  uso: MediaUse;
  value: string | null;
  onChange: (mediaId: string | null) => void;
  hint?: string;
  error?: string;
};

export function MediaField({ label, uso, value, onChange, hint, error }: MediaFieldProps) {
  const inputId = useId();
  const hintId = useId();
  const localErrorId = useId();
  const errorId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [uploaded, setUploaded] = useState<{ info: MediaInfo; previewUrl: string } | null>(null);

  useEffect(() => {
    const previewUrl = uploaded?.previewUrl;
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [uploaded]);

  const upload = useAdminMutation<File, MediaInfo>({
    request: (selected, { idempotencyKey }) => uploadMedia(selected, uso, idempotencyKey),
    onSuccess: (info) => {
      const selected = file;
      setUploaded({ info, previewUrl: selected ? URL.createObjectURL(selected) : '' });
      setFile(null);
      if (inputRef.current) inputRef.current.value = '';
      onChange(info.id);
    },
  });
  const discard = useAdminMutation<string, void>({
    request: (mediaId, { idempotencyKey }) => deleteMedia(mediaId, idempotencyKey),
    onSuccess: () => {
      setUploaded(null);
      onChange(null);
    },
  });

  const sessionUpload = uploaded && uploaded.info.id === value ? uploaded : null;

  return (
    <fieldset className="field">
      <legend className="field__label">{label}</legend>
      <p className="field__hint" id={hintId}>
        {hint ?? 'PNG, JPEG o WebP de hasta 5 MiB y 4096 x 4096 px. El archivo queda privado.'}
      </p>
      <p>
        {value ? (
          <>
            Imagen asociada: <code>{value.slice(0, 8)}</code>
            {sessionUpload
              ? ` (${sessionUpload.info.tipoContenido}, ${formatBytes(sessionUpload.info.bytes)}${
                  sessionUpload.info.ancho && sessionUpload.info.alto
                    ? `, ${sessionUpload.info.ancho} x ${sessionUpload.info.alto} px`
                    : ''
                })`
              : ' (el panel no puede mostrar archivos privados ya guardados)'}
          </>
        ) : (
          'Sin imagen asociada.'
        )}
      </p>
      {sessionUpload?.previewUrl ? (
        <img
          className="media-preview"
          src={sessionUpload.previewUrl}
          alt={`Vista previa local de ${label}`}
        />
      ) : null}
      <label className="field__label" htmlFor={inputId}>
        Seleccionar archivo para {label}
      </label>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        aria-invalid={localError || error ? true : undefined}
        aria-describedby={joinIds(hintId, localError && localErrorId, error && errorId)}
        onChange={(event) => {
          const selected = event.target.files?.[0] ?? null;
          upload.reset();
          if (!selected) {
            setFile(null);
            setLocalError(null);
            return;
          }
          const problem = validateLocalFile(selected);
          setLocalError(problem);
          setFile(problem ? null : selected);
        }}
      />
      {localError ? (
        <p id={localErrorId} role="alert" className="field__error">
          {localError}
        </p>
      ) : null}
      {upload.description ? <ErrorNotice error={upload.description} /> : null}
      {discard.description ? <ErrorNotice error={discard.description} /> : null}
      <div className="toolbar">
        <button
          type="button"
          className="button button--secondary"
          disabled={!file || upload.isPending}
          onClick={() => file && upload.mutate(file)}
        >
          {upload.isPending ? 'Subiendo…' : `Subir ${label}`}
        </button>
        {value ? (
          <button
            type="button"
            className="button button--secondary"
            onClick={() => {
              setUploaded(null);
              onChange(null);
            }}
          >
            Quitar {label} de la carta
          </button>
        ) : null}
        {sessionUpload ? (
          <button
            type="button"
            className="button button--danger"
            disabled={discard.isPending}
            onClick={() => discard.mutate(sessionUpload.info.id)}
          >
            {discard.isPending ? 'Eliminando…' : `Eliminar archivo subido de ${label}`}
          </button>
        ) : null}
      </div>
      {error ? (
        <span id={errorId} className="field__error">
          {error}
        </span>
      ) : null}
    </fieldset>
  );
}
