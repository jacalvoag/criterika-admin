import { render, screen } from '@testing-library/react';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionExpiryNotice } from './SessionExpiryNotice';

describe('Aviso de vencimiento de sesión', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-02T12:00:00Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('no se muestra cuando falta más de cinco minutos', () => {
    render(<SessionExpiryNotice expiresAt="2026-12-02T12:30:00Z" />);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('aparece al acercarse el vencimiento, avisa que no se puede extender y no ofrece extender', () => {
    render(<SessionExpiryNotice expiresAt="2026-12-02T12:10:00Z" />);
    expect(screen.queryByRole('status')).toBeNull();

    act(() => {
      vi.advanceTimersByTime(6 * 60 * 1000);
    });

    const notice = screen.getByRole('status');
    expect(notice).toHaveTextContent('Tu sesión está por vencer');
    expect(notice).toHaveTextContent('no puede extender la sesión');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('desaparece cuando la sesión ya venció y no se muestra sin fecha', () => {
    const { rerender } = render(<SessionExpiryNotice expiresAt="2026-12-02T11:59:00Z" />);
    expect(screen.queryByRole('status')).toBeNull();
    rerender(<SessionExpiryNotice expiresAt={null} />);
    expect(screen.queryByRole('status')).toBeNull();
  });
});
