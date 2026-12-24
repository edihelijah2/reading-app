/** Ids are lowercase words joined by hyphens, at most 64 characters. */
export function isId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length <= 64 &&
    /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value)
  );
}
