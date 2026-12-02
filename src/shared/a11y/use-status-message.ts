import { useCallback, useState } from 'react';

export function useStatusMessage(): readonly [string, (text: string) => void, () => void] {
  const [state, setState] = useState({ text: '', tick: 0 });
  const announce = useCallback((text: string) => {
    setState((previous) => ({ text, tick: previous.tick + 1 }));
  }, []);
  const clear = useCallback(() => setState((previous) => ({ text: '', tick: previous.tick })), []);
  const message =
    state.text && state.tick % 2 === 0 ? state.text + String.fromCharCode(160) : state.text;
  return [message, announce, clear] as const;
}
