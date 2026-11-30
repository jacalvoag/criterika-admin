import type { FieldPath, FieldValues, UseFormSetError } from 'react-hook-form';
import type { FieldIssue } from '@/shared/http/problem';

export function applyServerIssues<T extends FieldValues>(
  setError: UseFormSetError<T>,
  issues: readonly FieldIssue[],
  knownFields: readonly string[],
): FieldIssue[] {
  const unmatched: FieldIssue[] = [];

  for (const issue of issues) {
    const field = issue.path.split('.')[0] ?? '';
    if (knownFields.includes(field)) {
      setError(field as FieldPath<T>, { type: 'server', message: issue.message });
    } else {
      unmatched.push(issue);
    }
  }

  return unmatched;
}
