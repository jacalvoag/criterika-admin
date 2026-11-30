import { describe, expect, it } from 'vitest';
import { describeError } from './describe-error';
import { ApiError, NetworkError } from './problem';

describe('describeError', () => {
  it('prefiere el detalle del servidor', () => {
    const result = describeError(new ApiError({ status: 409, detail: 'Unidad en uso' }));
    expect(result.kind).toBe('conflict');
    expect(result.detail).toBe('Unidad en uso');
  });

  it('usa texto propio cuando el servidor no da detalle', () => {
    expect(describeError(new ApiError({ status: 412 })).kind).toBe('preconditionFailed');
    expect(describeError(new ApiError({ status: 428 })).kind).toBe('preconditionRequired');
    expect(describeError(new ApiError({ status: 403 })).detail).toMatch(/permiso/);
  });

  it('distingue la exigencia de reautenticación de un 403 normal', () => {
    const result = describeError(new ApiError({ status: 403, code: 'REAUTHENTICATION_REQUIRED' }));
    expect(result.kind).toBe('reauthentication');
  });

  it('marca 429 y 503 como reintentables con espera', () => {
    const result = describeError(new ApiError({ status: 429, retryAfterSeconds: 30 }));
    expect(result.kind).toBe('rateLimited');
    expect(result.retryable).toBe(true);
    expect(result.retryAfterSeconds).toBe(30);
    expect(describeError(new ApiError({ status: 503 })).retryable).toBe(true);
  });

  it('describe la pérdida de conexión y su incertidumbre', () => {
    const result = describeError(new NetworkError(true));
    expect(result.kind).toBe('network');
    expect(result.outcomeUncertain).toBe(true);
  });

  it('trata errores desconocidos sin filtrar su contenido', () => {
    const result = describeError(new Error('secreto interno'));
    expect(result.kind).toBe('unknown');
    expect(result.detail).not.toContain('secreto');
  });
});
