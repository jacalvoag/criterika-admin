import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useDocumentTitle } from './use-document-title';

type RouteAnnouncerProps = {
  mainId: string;
};

export function RouteAnnouncer({ mainId }: RouteAnnouncerProps) {
  const location = useLocation();
  const title = useDocumentTitle();
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    document.getElementById(mainId)?.focus({ preventScroll: false });
  }, [location.pathname, mainId]);

  return (
    <p className="visually-hidden" role="status" aria-live="polite" aria-atomic="true">
      {title}
    </p>
  );
}
