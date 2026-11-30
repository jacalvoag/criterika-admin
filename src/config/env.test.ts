import { describe, expect, it } from 'vitest';
import { readEnv } from './env';

describe('readEnv', () => {
  it('usa /api/v1 cuando no hay configuración', () => {
    expect(readEnv({}).apiBaseUrl).toBe('/api/v1');
  });

  it('quita la barra final de la URL base', () => {
    expect(readEnv({ VITE_API_BASE_URL: 'https://api.example.test/api/v1/' }).apiBaseUrl).toBe(
      'https://api.example.test/api/v1',
    );
  });

  it('rechaza URLs con credenciales incrustadas', () => {
    expect(() => readEnv({ VITE_API_BASE_URL: 'https://usuario:clave@api.example.test' })).toThrow(
      /credenciales/,
    );
  });

  it('rechaza una URL vacía', () => {
    expect(() => readEnv({ VITE_API_BASE_URL: '   ' })).toThrow();
  });
});
