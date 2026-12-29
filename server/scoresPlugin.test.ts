// @vitest-environment node
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { createScoresHandler } from './scoresPlugin';

let dir: string;
let server: Server;
let url: string;

beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), 'snake-scores-'));
  server = createServer(createScoresHandler(join(dir, 'data', 'scores.json')));
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterEach(async () => {
  await new Promise((resolve) => server.close(resolve));
  rmSync(dir, { recursive: true });
});

const post = (body: string) => fetch(url, { method: 'POST', body });

it('starts empty', async () => {
  expect(await (await fetch(url)).json()).toEqual([]);
});

it('saves scores, highest first', async () => {
  await post(JSON.stringify({ name: 'Ada', score: 20 }));
  const response = await post(JSON.stringify({ name: ' Lin ', score: 50 }));
  expect(response.status).toBe(201);
  expect(await (await fetch(url)).json()).toEqual([
    { name: 'Lin', score: 50 },
    { name: 'Ada', score: 20 },
  ]);
});

it('keeps only the top ten', async () => {
  for (let score = 1; score <= 12; score++) await post(JSON.stringify({ name: 'Ada', score }));
  const entries = (await (await fetch(url)).json()) as { score: number }[];
  expect(entries.map((entry) => entry.score)).toEqual([12, 11, 10, 9, 8, 7, 6, 5, 4, 3]);
});

it.each([
  ['malformed JSON', '{'],
  ['a blank name', '{"name":"  ","score":1}'],
  ['a negative score', '{"name":"Ada","score":-1}'],
  ['an oversized body', JSON.stringify({ name: 'Ada', score: 1, pad: 'x'.repeat(2000) })],
])('rejects %s', async (_label, body) => {
  expect((await post(body)).status).toBe(400);
});

it('rejects other methods', async () => {
  expect((await fetch(url, { method: 'DELETE' })).status).toBe(405);
});
