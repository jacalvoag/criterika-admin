import { useEffect, useRef } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { applyServerIssues } from '@/shared/forms/server-issues';
import { describeError } from '@/shared/http/describe-error';
import { useIntentKey } from '@/shared/http/idempotency';
import { isApiError } from '@/shared/http/problem';
import { ErrorNotice } from '@/shared/ui/ErrorNotice';
import { PageHeader } from '@/shared/ui/PageHeader';
import { StatusMessage } from '@/shared/ui/StatusMessage';
import { TextField } from '@/shared/ui/TextField';
import { resendChallenge, verifyChallenge } from './auth-api';
import { codeFormSchema, type CodeForm } from './schemas';
import { useChallengeStore, useSessionManager } from './session-context';
import { clockOffsetFrom, useChallengeState } from './stores';
import { formatDuration, useRemainingSeconds } from './use-countdown';

type CodeEntryProps = {
  challengeId: string;
  expiresAt: string;
  resendAt: string;
  maxAttempts: number;
  clockOffsetMs: number;
  returnTo: string | null;
};

function CodeEntry({
  challengeId,
  expiresAt,
  resendAt,
  maxAttempts,
  clockOffsetMs,
  returnTo,
}: CodeEntryProps) {
  const navigate = useNavigate();
  const manager = useSessionManager();
  const challenges = useChallengeStore();
  const verifyIntent = useIntentKey();
  const resendIntent = useIntentKey();
  const codeInputRef = useRef<HTMLInputElement | null>(null);

  const expiresIn = useRemainingSeconds(expiresAt, clockOffsetMs);
  const resendIn = useRemainingSeconds(resendAt, clockOffsetMs);

  const form = useForm<CodeForm>({
    resolver: zodResolver(codeFormSchema),
    defaultValues: { codigo: '' },
  });

  useEffect(
    () => () => {
      if (manager.getSnapshot().status === 'authenticated') challenges.clear();
    },
    [manager, challenges],
  );

  const verify = useMutation({
    mutationFn: (values: CodeForm) => verifyChallenge(challengeId, values, verifyIntent.current()),
    onSuccess: (session) => {
      verifyIntent.renew();
      manager.applySession(session);
      void navigate(returnTo ?? '/', { replace: true });
    },
    onError: (error) => {
      if (isApiError(error)) {
        applyServerIssues(form.setError, error.fieldIssues, ['codigo']);
        verifyIntent.renew();
        form.resetField('codigo');
        codeInputRef.current?.focus();
      }
    },
  });

  const resend = useMutation({
    mutationFn: () => resendChallenge(challengeId, resendIntent.current()),
    onSuccess: ({ data, serverDate }) => {
      resendIntent.renew();
      challenges.set({ challenge: data, clockOffsetMs: clockOffsetFrom(serverDate), returnTo });
      form.resetField('codigo');
      codeInputRef.current?.focus();
    },
    onError: (error) => {
      if (isApiError(error)) resendIntent.renew();
    },
  });

  const verifyError = verify.error ? describeError(verify.error) : null;
  const resendError = resend.error ? describeError(resend.error) : null;
  const expired = expiresIn === 0;
  const expiryStatus = expired
    ? 'El código venció. Solicita uno nuevo o vuelve a iniciar sesión.'
    : expiresIn <= 60
      ? 'Queda menos de un minuto para que venza el código.'
      : '';
  const codeRegistration = form.register('codigo');

  return (
    <div className="auth-card">
      <PageHeader
        title="Código de verificación"
        description="Escribe el código de seis dígitos que enviamos a tu correo."
      />
      {verifyError ? <ErrorNotice error={verifyError} /> : null}
      <StatusMessage message={expiryStatus} />
      <form
        noValidate
        onChange={() => verifyIntent.renew()}
        onSubmit={form.handleSubmit((values) => verify.mutate(values))}
        aria-busy={verify.isPending}
      >
        <TextField
          label="Código"
          hint={
            expired
              ? 'El código venció. Solicita uno nuevo o vuelve a iniciar sesión.'
              : `Vence en ${formatDuration(expiresIn)}. Tienes ${maxAttempts} intentos. Puedes pegar el código.`
          }
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={14}
          error={form.formState.errors.codigo?.message}
          {...codeRegistration}
          ref={(element) => {
            codeRegistration.ref(element);
            codeInputRef.current = element;
          }}
        />
        <button type="submit" className="button" disabled={verify.isPending}>
          {verify.isPending ? 'Verificando…' : 'Verificar código'}
        </button>
      </form>
      <section aria-labelledby="reenvio-titulo" className="auth-card__aside">
        <h2 id="reenvio-titulo" className="auth-card__subtitle">
          ¿No recibiste el código?
        </h2>
        {resendError ? <ErrorNotice error={resendError} /> : null}
        <button
          type="button"
          className="button button--secondary"
          disabled={resendIn > 0 || resend.isPending}
          onClick={() => resend.mutate()}
        >
          {resend.isPending ? 'Enviando…' : 'Reenviar código'}
        </button>
        {resendIn > 0 ? (
          <p className="field__hint">Podrás solicitar otro código en {formatDuration(resendIn)}.</p>
        ) : null}
      </section>
      <p>
        <Link to="/ingresar" onClick={() => challenges.clear()}>
          Volver a iniciar sesión
        </Link>
      </p>
    </div>
  );
}

export function VerifyCodePage() {
  const challenges = useChallengeStore();
  const state = useChallengeState(challenges);

  if (!state) return <Navigate to="/ingresar" replace />;

  return (
    <CodeEntry
      challengeId={state.challenge.id}
      expiresAt={state.challenge.expiraEn}
      resendAt={state.challenge.reenvioDisponibleEn}
      maxAttempts={state.challenge.maximoIntentos}
      clockOffsetMs={state.clockOffsetMs}
      returnTo={state.returnTo}
    />
  );
}
