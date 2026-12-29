export const BOARD_SIZE = 20;
export const POINTS_PER_FOOD = 10;

const START_DELAY_MS = 160;
const MIN_DELAY_MS = 70;
const SPEEDUP_PER_FOOD_MS = 4;
const MAX_QUEUED_TURNS = 2;

export type Direction = 'up' | 'down' | 'left' | 'right';
export type Status = 'idle' | 'running' | 'paused' | 'over' | 'won';

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface GameState {
  readonly status: Status;
  /** Head first. */
  readonly snake: readonly Point[];
  readonly direction: Direction;
  /** Turns waiting to be applied, one per tick. */
  readonly turns: readonly Direction[];
  /** Null only when the snake fills the board. */
  readonly food: Point | null;
  readonly score: number;
  /** Kept in state so the reducer stays pure. */
  readonly seed: number;
}

export type GameAction =
  | { type: 'start'; seed: number }
  | { type: 'turn'; direction: Direction }
  | { type: 'togglePause' }
  | { type: 'pause' }
  | { type: 'tick' };

const VECTORS: Record<Direction, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const OPPOSITE: Record<Direction, Direction> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};

export const samePoint = (a: Point, b: Point): boolean => a.x === b.x && a.y === b.y;

/** Mulberry32: returns a value in [0, 1) and the next seed. */
function random(seed: number): { value: number; seed: number } {
  const next = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(next ^ (next >>> 15), 1 | next);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return { value: ((t ^ (t >>> 14)) >>> 0) / 4294967296, seed: next };
}

function placeFood(snake: readonly Point[], seed: number): { food: Point | null; seed: number } {
  const free: Point[] = [];
  for (let y = 0; y < BOARD_SIZE; y++) {
    for (let x = 0; x < BOARD_SIZE; x++) {
      if (!snake.some((cell) => cell.x === x && cell.y === y)) free.push({ x, y });
    }
  }
  const roll = random(seed);
  return { food: free[Math.floor(roll.value * free.length)] ?? null, seed: roll.seed };
}

export function createGame(seed: number, status: Status = 'idle'): GameState {
  const y = Math.floor(BOARD_SIZE / 2);
  const snake = [6, 5, 4].map((x) => ({ x, y }));
  return { status, snake, direction: 'right', turns: [], score: 0, ...placeFood(snake, seed) };
}

export function tickDelay(score: number): number {
  const eaten = score / POINTS_PER_FOOD;
  return Math.max(MIN_DELAY_MS, START_DELAY_MS - eaten * SPEEDUP_PER_FOOD_MS);
}

function queueTurn(state: GameState, direction: Direction): GameState {
  if (state.status !== 'running' || state.turns.length >= MAX_QUEUED_TURNS) return state;
  const heading = state.turns.at(-1) ?? state.direction;
  if (direction === heading || direction === OPPOSITE[heading]) return state;
  return { ...state, turns: [...state.turns, direction] };
}

function tick(state: GameState): GameState {
  const head = state.snake[0];
  if (state.status !== 'running' || !head) return state;

  const [direction = state.direction, ...turns] = state.turns;
  const next = { x: head.x + VECTORS[direction].x, y: head.y + VECTORS[direction].y };
  const eats = state.food !== null && samePoint(next, state.food);
  // The tail moves out of the way unless the snake is growing this tick.
  const body = eats ? state.snake : state.snake.slice(0, -1);

  const hitsWall = next.x < 0 || next.y < 0 || next.x >= BOARD_SIZE || next.y >= BOARD_SIZE;
  if (hitsWall || body.some((cell) => samePoint(cell, next))) {
    return { ...state, direction, turns: [], status: 'over' };
  }

  const snake = [next, ...body];
  if (!eats) return { ...state, snake, direction, turns };

  const placed = placeFood(snake, state.seed);
  return {
    snake,
    direction,
    turns,
    score: state.score + POINTS_PER_FOOD,
    status: placed.food ? 'running' : 'won',
    ...placed,
  };
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'start':
      return createGame(action.seed, 'running');
    case 'turn':
      return queueTurn(state, action.direction);
    case 'togglePause':
      if (state.status === 'running') return { ...state, status: 'paused' };
      if (state.status === 'paused') return { ...state, status: 'running' };
      return state;
    case 'pause':
      return state.status === 'running' ? { ...state, status: 'paused' } : state;
    case 'tick':
      return tick(state);
  }
}
