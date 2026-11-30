import { newIdempotencyKey } from '@/shared/http/idempotency';
import { isApiError, isNetworkError, NetworkError } from '@/shared/http/problem';
import type { AuthBridge, SessionLossReason } from '@/shared/http/auth-bridge';
import { describeError, type ErrorDescription } from '@/shared/http/describe-error';
import { fetchIdentity, logoutSession, refreshSession } from './auth-api';
import type { AdminIdentity, AdminSession } from './schemas';

export type SessionStatus = 'unknown' | 'checking' | 'authenticated' | 'anonymous' | 'error';

export type SessionNotice = SessionLossReason | 'logout' | 'logout-unconfirmed' | null;

export type SessionSnapshot = {
  status: SessionStatus;
  identity: AdminIdentity | null;
  sessionExpiresAt: string | null;
  notice: SessionNotice;
  error: ErrorDescription | null;
};

export type LockRunner = <T>(name: string, task: () => Promise<T>) => Promise<T>;

export type BroadcastLike = {
  postMessage: (message: unknown) => void;
  addEventListener: (type: 'message', listener: (event: MessageEvent) => void) => void;
  close: () => void;
};

export type SessionManagerDeps = {
  onCleared: () => void;
  runExclusive?: LockRunner;
  channel?: BroadcastLike | null;
};

const REFRESH_LOCK = 'criterika-admin-refresh';
const MIN_REFRESH_DELAY_SECONDS = 5;
const REFRESH_MARGIN_SECONDS = 60;

const initialSnapshot: SessionSnapshot = {
  status: 'unknown',
  identity: null,
  sessionExpiresAt: null,
  notice: null,
  error: null,
};

export function browserLockRunner(): LockRunner | undefined {
  if (typeof navigator === 'undefined' || !navigator.locks) return undefined;
  const locks = navigator.locks;
  return (name, task) => locks.request(name, { mode: 'exclusive' }, task);
}

export function noticeForError(error: unknown): SessionLossReason {
  if (isApiError(error) && error.code === 'SESSION_EXPIRED') return 'expired';
  if (isApiError(error) && error.code === 'SESSION_REVOKED') return 'revoked';
  return 'unauthorized';
}

export class SessionManager {
  private snapshot: SessionSnapshot = initialSnapshot;
  private accessToken: string | null = null;
  private listeners = new Set<() => void>();
  private inflightRefresh: Promise<string | null> | null = null;
  private pendingRefreshKey: string | null = null;
  private refreshTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly deps: SessionManagerDeps;

  constructor(deps: SessionManagerDeps) {
    this.deps = deps;
    deps.channel?.addEventListener('message', (event) => {
      if (event.data === 'logout' && this.snapshot.status === 'authenticated') {
        this.clearLocal('logout');
      }
    });
  }

  readonly bridge: AuthBridge = {
    getAccessToken: () => this.accessToken,
    refreshAccess: () => this.refreshAccess(),
    handleSessionLost: (reason) => {
      if (this.snapshot.status === 'anonymous') return;
      this.clearLocal(reason);
    },
  };

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): SessionSnapshot => this.snapshot;

  getAccessToken(): string | null {
    return this.accessToken;
  }

  async ensureSession(): Promise<void> {
    if (this.snapshot.status === 'authenticated' || this.snapshot.status === 'anonymous') return;
    if (this.snapshot.status === 'checking') {
      await this.inflightRefresh?.catch(() => undefined);
      return;
    }
    this.update({ status: 'checking', error: null });
    try {
      const token = await this.refreshAccess();
      if (token === null && this.getSnapshot().status === 'checking') {
        this.update({ status: 'anonymous' });
      }
    } catch (error) {
      this.update({ status: 'error', error: describeError(error) });
    }
  }

  applySession(session: AdminSession): void {
    const previous = this.snapshot.identity;
    if (previous && previous.id !== session.administrador.id) this.deps.onCleared();

    this.accessToken = session.accessToken;
    this.update({
      status: 'authenticated',
      identity: session.administrador,
      sessionExpiresAt: session.sessionExpiresAt,
      notice: null,
      error: null,
    });
    this.scheduleRefresh(session.accessExpiresIn);
  }

  refreshAccess(): Promise<string | null> {
    this.inflightRefresh ??= this.runRefresh().finally(() => {
      this.inflightRefresh = null;
    });
    return this.inflightRefresh;
  }

  async revalidate(): Promise<void> {
    if (this.snapshot.status !== 'authenticated') return;
    try {
      const identity = await fetchIdentity();
      if (this.snapshot.identity && this.snapshot.identity.id !== identity.id) {
        this.deps.onCleared();
      }
      this.update({ identity });
    } catch (error) {
      if (!isApiError(error) && !isNetworkError(error)) throw error;
    }
  }

  async logout(): Promise<boolean> {
    const key = newIdempotencyKey();
    let confirmed = true;
    try {
      await logoutSession(key);
    } catch {
      confirmed = false;
    }
    this.deps.channel?.postMessage('logout');
    this.clearLocal(confirmed ? 'logout' : 'logout-unconfirmed');
    return confirmed;
  }

  clearLocal(notice: SessionNotice): void {
    this.cancelRefreshTimer();
    this.accessToken = null;
    this.pendingRefreshKey = null;
    this.deps.onCleared();
    this.update({
      status: 'anonymous',
      identity: null,
      sessionExpiresAt: null,
      notice,
      error: null,
    });
  }

  dispose(): void {
    this.cancelRefreshTimer();
    this.deps.channel?.close();
    this.listeners.clear();
  }

  private async runRefresh(): Promise<string | null> {
    this.pendingRefreshKey ??= newIdempotencyKey();
    const key = this.pendingRefreshKey;
    const exclusive = this.deps.runExclusive ?? ((_, task) => task());

    try {
      const session = await exclusive(REFRESH_LOCK, () => refreshSession(key));
      this.pendingRefreshKey = null;
      this.applySession(session);
      return session.accessToken;
    } catch (error) {
      if (error instanceof NetworkError) throw error;
      this.pendingRefreshKey = null;
      if (isApiError(error) && (error.status === 401 || error.code === 'AUTHENTICATION_REQUIRED')) {
        const hadSession = this.snapshot.status === 'authenticated';
        this.clearLocal(hadSession ? noticeForError(error) : null);
        return null;
      }
      throw error;
    }
  }

  private scheduleRefresh(accessExpiresIn: number): void {
    this.cancelRefreshTimer();
    const seconds =
      accessExpiresIn > REFRESH_MARGIN_SECONDS * 2
        ? accessExpiresIn - REFRESH_MARGIN_SECONDS
        : Math.max(MIN_REFRESH_DELAY_SECONDS, accessExpiresIn / 2);
    this.refreshTimer = setTimeout(() => {
      this.refreshTimer = null;
      this.refreshAccess().catch(() => undefined);
    }, seconds * 1000);
  }

  private cancelRefreshTimer(): void {
    if (this.refreshTimer !== null) clearTimeout(this.refreshTimer);
    this.refreshTimer = null;
  }

  private update(patch: Partial<SessionSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...patch };
    this.listeners.forEach((listener) => listener());
  }
}
