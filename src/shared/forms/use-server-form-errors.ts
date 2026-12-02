import { useEffect, useMemo } from 'react';
import type { FieldPath, FieldValues, UseFormSetError } from 'react-hook-form';
import type { ErrorDescription } from '@/shared/http/describe-error';
import { planServerIssues, type ServerFieldMap } from './server-paths';

export function useServerFormErrors<T extends FieldValues>(
  setError: UseFormSetError<T>,
  description: ErrorDescription | null,
  map: ServerFieldMap,
): ErrorDescription | null {
  const plan = useMemo(
    () => (description ? planServerIssues(description.fieldIssues, map) : null),
    [description, map],
  );

  useEffect(() => {
    if (!plan) return;
    for (const issue of plan.matched) {
      setError(issue.formPath as FieldPath<T>, { type: 'server', message: issue.message });
    }
  }, [plan, setError]);

  if (!description || !plan) return null;
  if (description.fieldIssues.length > 0 && plan.unmatched.length === 0) return null;
  return { ...description, fieldIssues: plan.unmatched };
}
