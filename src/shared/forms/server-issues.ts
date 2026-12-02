import type { FieldPath, FieldValues, UseFormSetError } from 'react-hook-form';
import type { FieldIssue } from '@/shared/http/problem';
import { planServerIssues, type ServerFieldMap } from './server-paths';

export function applyServerIssues<T extends FieldValues>(
  setError: UseFormSetError<T>,
  issues: readonly FieldIssue[],
  map: ServerFieldMap,
): FieldIssue[] {
  const plan = planServerIssues(issues, map);
  for (const issue of plan.matched) {
    setError(issue.formPath as FieldPath<T>, { type: 'server', message: issue.message });
  }
  return plan.unmatched;
}
