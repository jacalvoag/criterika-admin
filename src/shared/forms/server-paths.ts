import type { FieldIssue } from '@/shared/http/problem';

export type ServerFieldRule = { server: string; form: string };
export type ServerFieldMap = readonly (string | ServerFieldRule)[];

export type PlannedServerIssues = {
  matched: { formPath: string; message: string }[];
  unmatched: FieldIssue[];
};

const INDEX = /^\d+$/;

function normalize(entry: string | ServerFieldRule): ServerFieldRule {
  return typeof entry === 'string' ? { server: entry, form: entry } : entry;
}

function resolveFormPath(path: string, map: ServerFieldMap): string | null {
  const segments = path.split('.');
  for (const entry of map) {
    const rule = normalize(entry);
    const pattern = rule.server.split('.');
    if (pattern.length !== segments.length) continue;
    const indexes: string[] = [];
    const fits = pattern.every((part, position) => {
      const segment = segments[position] ?? '';
      if (part === '*') {
        if (!INDEX.test(segment)) return false;
        indexes.push(segment);
        return true;
      }
      return part === segment;
    });
    if (!fits) continue;
    let used = 0;
    return rule.form
      .split('.')
      .map((part) => (part === '*' ? (indexes[used++] ?? '0') : part))
      .join('.');
  }
  return null;
}

export function planServerIssues(
  issues: readonly FieldIssue[],
  map: ServerFieldMap,
): PlannedServerIssues {
  const plan: PlannedServerIssues = { matched: [], unmatched: [] };
  for (const issue of issues) {
    const formPath = resolveFormPath(issue.path, map);
    if (formPath === null) plan.unmatched.push(issue);
    else plan.matched.push({ formPath, message: issue.message });
  }
  return plan;
}
