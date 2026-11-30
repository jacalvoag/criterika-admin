import { useCallback, useRef } from 'react';

export function newIdempotencyKey(): string {
  return crypto.randomUUID();
}

export type IntentKey = {
  current: () => string;
  renew: () => string;
};

export function createIntentKey(): IntentKey {
  let key: string | null = null;

  return {
    current: () => {
      key ??= newIdempotencyKey();
      return key;
    },
    renew: () => {
      key = newIdempotencyKey();
      return key;
    },
  };
}

export function useIntentKey(): IntentKey {
  const ref = useRef<IntentKey | null>(null);
  ref.current ??= createIntentKey();
  const intent = ref.current;

  const current = useCallback(() => intent.current(), [intent]);
  const renew = useCallback(() => intent.renew(), [intent]);

  return { current, renew };
}
