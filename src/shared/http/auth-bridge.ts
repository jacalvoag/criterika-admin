export type SessionLossReason = 'expired' | 'revoked' | 'unauthorized';

export type AuthBridge = {
  getAccessToken: () => string | null;
  refreshAccess: () => Promise<string | null>;
  handleSessionLost: (reason: SessionLossReason) => void;
};

const unconfiguredBridge: AuthBridge = {
  getAccessToken: () => null,
  refreshAccess: () => Promise.resolve(null),
  handleSessionLost: () => undefined,
};

let activeBridge: AuthBridge = unconfiguredBridge;

export function configureAuthBridge(bridge: AuthBridge): void {
  activeBridge = bridge;
}

export function resetAuthBridge(): void {
  activeBridge = unconfiguredBridge;
}

export function getAuthBridge(): AuthBridge {
  return activeBridge;
}
