import type { ReactNode } from 'react';
import { useFallbackPageTitle } from '@/shared/a11y/use-document-title';
import { describeError } from '@/shared/http/describe-error';
import { ErrorNotice } from './ErrorNotice';
import { LoadingIndicator } from './LoadingIndicator';

type ResourceStateProps = {
  isPending: boolean;
  error: unknown;
  onRetry?: () => void;
  children: ReactNode;
  loadingLabel?: string;
};

export function ResourceState({
  isPending,
  error,
  onRetry,
  children,
  loadingLabel,
}: ResourceStateProps) {
  const description = error ? describeError(error) : null;
  useFallbackPageTitle(!isPending && description ? description.title : null);
  if (isPending) return <LoadingIndicator label={loadingLabel} />;
  if (description) {
    return (
      <ErrorNotice
        error={{ ...description, retryable: description.retryable || onRetry !== undefined }}
        onRetry={onRetry}
      />
    );
  }
  return <>{children}</>;
}
