import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { fetchScores, submitScore } from './scores';

const fetchMock = vi.fn<typeof fetch>();
const ada = { name: 'Ada', score: 30 };

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

it('loads scores from the server', async () => {
  fetchMock.mockResolvedValue(Response.json([ada]));
  expect(await fetchScores()).toEqual({ entries: [ada], source: 'server' });
});

it('posts a score as JSON', async () => {
  fetchMock.mockResolvedValue(Response.json([ada], { status: 201 }));
  expect(await submitScore(ada)).toEqual({ entries: [ada], source: 'server' });
  const [url, init] = fetchMock.mock.calls[0]!;
  expect(url).toBe('/api/scores');
  expect(init).toMatchObject({ method: 'POST', body: JSON.stringify(ada) });
});

it('saves on the device when the server is unreachable', async () => {
  fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
  await submitScore(ada);
  expect(await fetchScores()).toEqual({ entries: [ada], source: 'device' });
});

it.each([
  ['an error status', () => new Response('nope', { status: 500 })],
  ['an HTML page, as static hosts return', () => new Response('<!doctype html>')],
  ['malformed entries', () => Response.json([{ name: 'Ada' }])],
])('falls back to the device on %s', async (_label, response) => {
  fetchMock.mockResolvedValue(response());
  expect(await fetchScores()).toEqual({ entries: [], source: 'device' });
});
