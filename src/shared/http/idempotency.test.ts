import { describe, expect, it } from 'vitest';
import { createIntentKey, newIdempotencyKey } from './idempotency';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('idempotencia', () => {
  it('genera UUID v4 distintos', () => {
    const first = newIdempotencyKey();
    expect(first).toMatch(uuidPattern);
    expect(newIdempotencyKey()).not.toBe(first);
  });

  it('conserva la clave de una misma intención entre reintentos', () => {
    const intent = createIntentKey();
    expect(intent.current()).toBe(intent.current());
  });

  it('genera otra clave solo al renovar', () => {
    const intent = createIntentKey();
    const first = intent.current();
    const second = intent.renew();
    expect(second).not.toBe(first);
    expect(intent.current()).toBe(second);
  });
});
