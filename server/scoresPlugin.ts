import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { dirname } from 'node:path';
import type { Plugin } from 'vite';
import { addEntry, parseEntries, parseEntry, type ScoreEntry } from '../src/api/scoreEntry.ts';

const MAX_BODY_BYTES = 1024;

function readScores(file: string): ScoreEntry[] {
  try {
    return parseEntries(JSON.parse(readFileSync(file, 'utf8'))) ?? [];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
}

async function readEntry(req: IncomingMessage): Promise<ScoreEntry | null> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size <= MAX_BODY_BYTES) chunks.push(chunk);
  }
  if (size > MAX_BODY_BYTES) return null;
  try {
    return parseEntry(JSON.parse(Buffer.concat(chunks).toString('utf8')));
  } catch {
    return null;
  }
}

export function createScoresHandler(file: string) {
  return async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    const send = (status: number, body: unknown) => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(body));
    };
    try {
      if (req.method === 'GET') return send(200, readScores(file));
      if (req.method !== 'POST') return send(405, { error: 'Method not allowed' });

      const entry = await readEntry(req);
      if (!entry) return send(400, { error: 'Invalid score' });
      const entries = addEntry(readScores(file), entry);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, JSON.stringify(entries, null, 2));
      send(201, entries);
    } catch (error) {
      console.error('Scores API failed:', error);
      send(500, { error: 'Could not access scores' });
    }
  };
}

/** Serves /api/scores from `vite dev` and `vite preview`. */
export function scoresApi(file: string): Plugin {
  const handler = createScoresHandler(file);
  return {
    name: 'scores-api',
    configureServer: ({ middlewares }) => void middlewares.use('/api/scores', handler),
    configurePreviewServer: ({ middlewares }) => void middlewares.use('/api/scores', handler),
  };
}
