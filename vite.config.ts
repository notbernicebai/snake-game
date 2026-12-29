import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { scoresApi } from './server/scoresPlugin.ts';

const scoresFile = fileURLToPath(new URL('./data/scores.json', import.meta.url));

export default defineConfig({
  plugins: [react(), scoresApi(scoresFile)],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}', 'server/**/*.test.ts'],
  },
});
