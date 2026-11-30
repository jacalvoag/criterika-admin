import { useEffect, useState } from 'react';
import { remainingSeconds } from './stores';

export function useRemainingSeconds(targetIso: string, clockOffsetMs: number): number {
  const [remaining, setRemaining] = useState(() => remainingSeconds(targetIso, clockOffsetMs));

  useEffect(() => {
    const tick = () => setRemaining(remainingSeconds(targetIso, clockOffsetMs));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [targetIso, clockOffsetMs]);

  return remaining;
}

export function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
