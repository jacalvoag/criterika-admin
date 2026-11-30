import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { resetAuthBridge } from '@/shared/http/auth-bridge';
import { mockServer } from './server';

beforeAll(() => {
  mockServer.listen({ onUnhandledFrame: 'error' });
  HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close ??= function close(this: HTMLDialogElement) {
    this.removeAttribute('open');
  };
});

afterEach(() => {
  cleanup();
  mockServer.resetHandlers();
  resetAuthBridge();
});

afterAll(() => mockServer.close());
