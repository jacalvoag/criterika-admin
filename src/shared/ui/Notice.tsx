import type { ReactNode } from 'react';

type NoticeProps = {
  tone: 'warning' | 'success' | 'info';
  title?: string;
  children: ReactNode;
};

export function Notice({ tone, title, children }: NoticeProps) {
  const toneClass = tone === 'info' ? '' : ` notice--${tone}`;

  return (
    <div role="status" className={`notice${toneClass}`}>
      {title ? <p className="notice__title">{title}</p> : null}
      <p>{children}</p>
    </div>
  );
}
