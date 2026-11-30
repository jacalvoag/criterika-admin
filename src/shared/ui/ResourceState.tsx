import type { ReactNode } from 'react';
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
  if (isPending) return <LoadingIndicator label={loadingLabel} />;
  if (error) {
    const description = describeError(error);
    return (
      <ErrorNotice
        error={{ ...description, retryable: description.retryable || onRetry !== undefined }}
        onRetry={onRetry}
      />
    );
  }
  return <>{children}</>;
}
