import { addEntry, parseEntries, type ScoreEntry } from './scoreEntry';

const ENDPOINT = '/api/scores';
const STORAGE_KEY = 'snake.scores';
const TIMEOUT_MS = 5000;

export interface Leaderboard {
  entries: ScoreEntry[];
  /** "device" means the API was unreachable and this browser's storage was used. */
  source: 'server' | 'device';
}

async function request(init?: RequestInit): Promise<ScoreEntry[]> {
  const response = await fetch(ENDPOINT, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`Scores API responded with ${response.status}`);
  const entries = parseEntries(await response.json());
  if (!entries) throw new Error('Scores API returned an unexpected response');
  return entries;
}

function readDevice(): ScoreEntry[] {
  try {
    return parseEntries(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')) ?? [];
  } catch {
    return [];
  }
}

export async function fetchScores(): Promise<Leaderboard> {
  try {
    return { entries: await request(), source: 'server' };
  } catch {
    return { entries: readDevice(), source: 'device' };
  }
}

/** Rejects only if the score could not be saved anywhere. */
export async function submitScore(entry: ScoreEntry): Promise<Leaderboard> {
  try {
    const entries = await request({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
    });
    return { entries, source: 'server' };
  } catch {
    const entries = addEntry(readDevice(), entry);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    return { entries, source: 'device' };
  }
}
