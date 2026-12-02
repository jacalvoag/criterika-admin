import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useDialogFocus } from '@/shared/a11y/use-dialog-focus';
import { describeError } from '@/shared/http/describe-error';
import { useIntentKey } from '@/shared/http/idempotency';
import { isApiError } from '@/shared/http/problem';
import { ErrorNotice } from '@/shared/ui/ErrorNotice';
import { TextField } from '@/shared/ui/TextField';
import { confirmIdentity } from './auth-api';
import { reauthFormSchema, type ReauthForm } from './schemas';

type ReauthContextValue = {
  runWithReauth: <T>(operation: () => Promise<T>) => Promise<T>;
};

const ReauthContext = createContext<ReauthContextValue | null>(null);

type ReauthDialogProps = {
  onConfirmed: () => void;
  onCancelled: () => void;
};

function ReauthDialog({ onConfirmed, onCancelled }: ReauthDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const intent = useIntentKey();
  const form = useForm<ReauthForm>({
    resolver: zodResolver(reauthFormSchema),
    defaultValues: { contrasena: '' },
  });

  const passwordRef = useRef<HTMLInputElement | null>(null);
  useDialogFocus(dialogRef, { initialFocus: passwordRef });

  const mutation = useMutation({
    mutationFn: (values: ReauthForm) => confirmIdentity(values.contrasena, intent.current()),
    onSuccess: () => {
      form.reset();
      intent.renew();
      onConfirmed();
    },
    onError: (error) => {
      if (isApiError(error)) intent.renew();
      form.resetField('contrasena');
    },
  });

  const passwordField = form.register('contrasena');
  const rejected = isApiError(mutation.error) && mutation.error.status === 401;
  const error = mutation.error ? describeError(mutation.error) : null;

  return (
    <dialog
      ref={dialogRef}
      className="dialog"
      aria-labelledby="reauth-titulo"
      aria-describedby="reauth-descripcion"
      onCancel={(event) => {
        event.preventDefault();
        onCancelled();
      }}
    >
      <form
        noValidate
        onChange={() => intent.renew()}
        onSubmit={form.handleSubmit((values) => {
          if (!mutation.isPending) mutation.mutate(values);
        })}
        aria-busy={mutation.isPending}
      >
        <h2 id="reauth-titulo">Confirma tu identidad</h2>
        <p id="reauth-descripcion">
          Esta acción exige una verificación reciente de tu sesión administrativa. Escribe tu
          contraseña. Esta confirmación es tuya y no sustituye la verificación de identidad del
          titular de un expediente.
        </p>
        {rejected ? (
          <div role="alert" className="notice notice--error">
            <p>La contraseña no es correcta.</p>
          </div>
        ) : error ? (
          <ErrorNotice error={error} />
        ) : null}
        <TextField
          label="Contraseña"
          type="password"
          autoComplete="current-password"
          error={form.formState.errors.contrasena?.message}
          {...passwordField}
          ref={(element) => {
            passwordField.ref(element);
            passwordRef.current = element;
          }}
        />
        <p role="status" className="visually-hidden">
          {mutation.isPending ? 'Confirmando la identidad…' : ''}
        </p>
        <div className="dialog__actions">
          <button type="button" className="button button--secondary" onClick={onCancelled}>
            Cancelar
          </button>
          <button type="submit" className="button" aria-disabled={mutation.isPending}>
            {mutation.isPending ? 'Confirmando…' : 'Confirmar'}
          </button>
        </div>
      </form>
    </dialog>
  );
}

export function ReauthProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const resolver = useRef<((confirmed: boolean) => void) | null>(null);

  const requestReauth = useCallback(
    () =>
      new Promise<boolean>((resolve) => {
        resolver.current = resolve;
        setOpen(true);
      }),
    [],
  );

  const settle = useCallback((confirmed: boolean) => {
    setOpen(false);
    resolver.current?.(confirmed);
    resolver.current = null;
  }, []);

  const runWithReauth = useCallback(
    async <T,>(operation: () => Promise<T>): Promise<T> => {
      try {
        return await operation();
      } catch (error) {
        if (describeError(error).kind !== 'reauthentication') throw error;
        const confirmed = await requestReauth();
        if (!confirmed) throw error;
        return operation();
      }
    },
    [requestReauth],
  );

  const value = useMemo(() => ({ runWithReauth }), [runWithReauth]);

  return (
    <ReauthContext value={value}>
      {children}
      {open ? (
        <ReauthDialog onConfirmed={() => settle(true)} onCancelled={() => settle(false)} />
      ) : null}
    </ReauthContext>
  );
}

export function useReauth(): ReauthContextValue {
  const value = useContext(ReauthContext);
  if (!value) throw new Error('ReauthProvider no está presente en el árbol.');
  return value;
}
