import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router-dom';
import { applyServerIssues } from '@/shared/forms/server-issues';
import { describeError } from '@/shared/http/describe-error';
import { useIntentKey } from '@/shared/http/idempotency';
import { isApiError } from '@/shared/http/problem';
import { ErrorNotice } from '@/shared/ui/ErrorNotice';
import { Notice } from '@/shared/ui/Notice';
import { PageHeader } from '@/shared/ui/PageHeader';
import { TextField } from '@/shared/ui/TextField';
import { createChallenge } from './auth-api';
import { describeSessionNotice } from './session-notices';
import { credentialsFormSchema, type CredentialsForm } from './schemas';
import { useChallengeStore, useSession } from './session-context';
import { clockOffsetFrom, safeReturnPath } from './stores';

const FIELDS = ['correo', 'contrasena'];

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const session = useSession();
  const challenges = useChallengeStore();
  const intent = useIntentKey();

  const form = useForm<CredentialsForm>({
    resolver: zodResolver(credentialsFormSchema),
    defaultValues: { correo: '', contrasena: '' },
  });

  const mutation = useMutation({
    mutationFn: (values: CredentialsForm) => createChallenge(values, intent.current()),
    onSuccess: ({ data, serverDate }) => {
      const state: unknown = location.state;
      const from =
        typeof state === 'object' && state !== null ? (state as { from?: unknown }).from : null;
      challenges.set({
        challenge: data,
        clockOffsetMs: clockOffsetFrom(serverDate),
        returnTo: safeReturnPath(from),
      });
      form.reset();
      intent.renew();
      void navigate('/verificar-codigo');
    },
    onError: (error) => {
      if (isApiError(error)) {
        applyServerIssues(form.setError, error.fieldIssues, FIELDS);
        intent.renew();
      }
    },
  });

  const notice = describeSessionNotice(session.notice);
  const error = mutation.error ? describeError(mutation.error) : null;
  const invalidCredentials = isApiError(mutation.error) && mutation.error.status === 401;
  const fieldErrors = form.formState.errors;

  return (
    <div className="auth-card">
      <PageHeader
        title="Iniciar sesión"
        description="Acceso exclusivo para administradores de Criterika."
      />
      {notice ? (
        <Notice tone={notice.tone} title={notice.title}>
          {notice.text}
        </Notice>
      ) : null}
      {invalidCredentials ? (
        <div role="alert" className="notice notice--error">
          <p className="notice__title">No se pudo iniciar sesión</p>
          <p>El correo o la contraseña no son correctos, o la cuenta no puede acceder.</p>
        </div>
      ) : error ? (
        <ErrorNotice error={error} />
      ) : null}
      <form
        noValidate
        onChange={() => intent.renew()}
        onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
        aria-busy={mutation.isPending}
      >
        <TextField
          label="Correo electrónico"
          type="email"
          autoComplete="username"
          error={fieldErrors.correo?.message}
          {...form.register('correo')}
        />
        <TextField
          label="Contraseña"
          type="password"
          autoComplete="current-password"
          error={fieldErrors.contrasena?.message}
          {...form.register('contrasena')}
        />
        <button type="submit" className="button" disabled={mutation.isPending}>
          {mutation.isPending ? 'Verificando…' : 'Continuar'}
        </button>
      </form>
      <p className="auth-card__aside">
        Después de validar tus credenciales enviaremos un código a tu correo. No existe registro
        público de administradores.
      </p>
    </div>
  );
}
