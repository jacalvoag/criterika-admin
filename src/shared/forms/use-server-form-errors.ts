import { useEffect } from 'react';
import type { FieldPath, FieldValues, UseFormSetError } from 'react-hook-form';
import type { ErrorDescription } from '@/shared/http/describe-error';

export function useServerFormErrors<T extends FieldValues>(
  setError: UseFormSetError<T>,
  description: ErrorDescription | null,
  fields: readonly string[],
): ErrorDescription | null {
  useEffect(() => {
    if (!description) return;
    for (const issue of description.fieldIssues) {
      const field = issue.path.split('.')[0] ?? '';
      if (fields.includes(field)) {
        setError(field as FieldPath<T>, { type: 'server', message: issue.message });
      }
    }
  }, [description, fields, setError]);

  if (!description) return null;
  const matched = description.fieldIssues.some((issue) =>
    fields.includes(issue.path.split('.')[0] ?? ''),
  );
  return matched ? null : description;
}
