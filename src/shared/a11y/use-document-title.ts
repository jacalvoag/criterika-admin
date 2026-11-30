import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

export const APP_NAME = 'Criterika · Panel administrativo';

export function composeTitle(pageTitle: string | null): string {
  return pageTitle ? `${pageTitle} · ${APP_NAME}` : APP_NAME;
}

export function usePageTitle(pageTitle: string): void {
  useEffect(() => {
    document.title = composeTitle(pageTitle);
  }, [pageTitle]);
}

export function useDocumentTitle(): string {
  const location = useLocation();
  const [title, setTitle] = useState(document.title);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setTitle(document.title));
    return () => cancelAnimationFrame(frame);
  }, [location.pathname]);

  return title;
}
