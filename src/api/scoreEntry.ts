export const MAX_NAME_LENGTH = 16;
export const MAX_ENTRIES = 10;

export interface ScoreEntry {
  name: string;
  score: number;
}

/** Returns a clean entry, or null if the value isn't a valid score. */
export function parseEntry(value: unknown): ScoreEntry | null {
  if (typeof value !== 'object' || value === null) return null;
  const { name, score } = value as Record<string, unknown>;
  if (typeof name !== 'string' || typeof score !== 'number') return null;
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > MAX_NAME_LENGTH) return null;
  if (!Number.isSafeInteger(score) || score < 0) return null;
  return { name: trimmed, score };
}

export function parseEntries(value: unknown): ScoreEntry[] | null {
  if (!Array.isArray(value)) return null;
  const entries = value.map(parseEntry);
  return entries.every((entry) => entry !== null) ? entries : null;
}

/** Highest first; on a tie, the earlier score stays ahead. */
export function addEntry(entries: readonly ScoreEntry[], entry: ScoreEntry): ScoreEntry[] {
  return [...entries, entry].sort((a, b) => b.score - a.score).slice(0, MAX_ENTRIES);
}
