import { useEffect, useState } from 'react';
import { Notice } from '@/shared/ui/Notice';

export const SESSION_WARNING_SECONDS = 300;
const CHECK_INTERVAL_MS = 15_000;

const timeFormatter = new Intl.DateTimeFormat('es-MX', { timeStyle: 'short' });

export function secondsUntil(expiresAt: string, now: number): number {
  return Math.ceil((new Date(expiresAt).getTime() - now) / 1000);
}

export function SessionExpiryNotice({ expiresAt }: { expiresAt: string | null }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), CHECK_INTERVAL_MS);
    return () => clearInterval(timer);
  }, []);

  if (!expiresAt) return null;
  const remaining = secondsUntil(expiresAt, now);
  if (remaining <= 0 || remaining > SESSION_WARNING_SECONDS) return null;

  return (
    <Notice tone="warning" title="Tu sesión está por vencer">
      La sesión vence a las {timeFormatter.format(new Date(expiresAt))}. Guarda los cambios
      pendientes: después tendrás que iniciar sesión de nuevo y esta aplicación no puede extender la
      sesión.
    </Notice>
  );
}
