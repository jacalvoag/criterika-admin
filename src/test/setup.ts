import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { resetAuthBridge } from '@/shared/http/auth-bridge';
import { mockServer } from './server';

beforeAll(() => mockServer.listen({ onUnhandledFrame: 'error' }));

afterEach(() => {
  cleanup();
  mockServer.resetHandlers();
  resetAuthBridge();
});

afterAll(() => mockServer.close());
