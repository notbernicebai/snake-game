# Snake

A snake game built with React and TypeScript, with a leaderboard served over HTTP.

## Run it

Needs Node 24 or later.

```sh
npm install
npm run dev
```

Steer with the arrow keys or WASD, or swipe on a phone. Space starts and pauses.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the game locally |
| `npm test` | Run the tests |
| `npm run lint` | Check the code with ESLint |
| `npm run build` | Type check and build into `dist/` |
| `npm run preview` | Serve the built game |

## How it's organised

- `src/game/engine.ts`: the rules, as a pure reducer with no React or DOM code.
- `src/hooks/`: the game timer and keyboard input, and leaderboard state.
- `src/components/`: the board, the save form and the leaderboard.
- `src/api/`: the scores client and the validation it shares with the server.
- `server/scoresPlugin.ts`: `GET` and `POST /api/scores`, saved to `data/scores.json`.

## Deploying

The scores API runs inside Vite's dev and preview servers. On a static host there is
no API, so the game keeps scores in the player's browser. For a shared leaderboard,
serve `/api/scores` from your own backend. Scores come from the browser unverified, so
a public leaderboard would also need protection against made-up scores.
