/**
 * Returns the first stage name that repeats an earlier one (ignoring case and
 * surrounding spaces), or null. The database cannot enforce this itself: its
 * unique rule includes ownerId, which is always null in the single-user app,
 * and SQLite treats every null as different.
 */
export function findDuplicateStageName(names: string[]): string | null {
  const seen = new Set<string>();
  for (const name of names) {
    const key = name.trim().toLocaleLowerCase();
    if (seen.has(key)) return name.trim();
    seen.add(key);
  }
  return null;
}
