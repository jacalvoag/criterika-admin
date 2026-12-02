export function joinIds(
  ...ids: readonly (string | false | null | undefined)[]
): string | undefined {
  const joined = ids.filter(Boolean).join(' ');
  return joined || undefined;
}
