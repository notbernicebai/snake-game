import { describe, expect, it } from 'vitest';
import {
  BOARD_SIZE,
  createGame,
  gameReducer,
  samePoint,
  tickDelay,
  type Direction,
  type GameState,
  type Point,
} from './engine';

const running = (overrides: Partial<GameState> = {}): GameState => ({
  ...createGame(1, 'running'),
  food: { x: 0, y: 0 },
  ...overrides,
});
const tick = (state: GameState) => gameReducer(state, { type: 'tick' });
const turn = (state: GameState, direction: Direction) =>
  gameReducer(state, { type: 'turn', direction });

describe('movement', () => {
  it('moves one cell and keeps its length', () => {
    expect(tick(running()).snake).toEqual([
      { x: 7, y: 10 },
      { x: 6, y: 10 },
      { x: 5, y: 10 },
    ]);
  });

  it('only moves while running', () => {
    const paused = running({ status: 'paused' });
    expect(tick(paused)).toBe(paused);
  });

  it('ignores a reversal', () => {
    const state = running();
    expect(turn(state, 'left')).toBe(state);
  });

  it('applies two quick turns on successive ticks', () => {
    const state = tick(tick(turn(turn(running(), 'up'), 'left')));
    expect(state.snake[0]).toEqual({ x: 5, y: 9 });
    expect(state.direction).toBe('left');
  });

  it('checks reversals against the queued turn, not the current heading', () => {
    expect(turn(turn(running(), 'up'), 'down').turns).toEqual(['up']);
  });
});

describe('eating', () => {
  it('grows, scores and moves the food to a free cell', () => {
    const state = tick(running({ food: { x: 7, y: 10 } }));
    expect(state.snake).toHaveLength(4);
    expect(state.score).toBe(10);
    expect(state.food).not.toBeNull();
    expect(state.snake.some((cell) => samePoint(cell, state.food!))).toBe(false);
  });

  it('wins when the board is full', () => {
    const cells: Point[] = [];
    for (let y = 0; y < BOARD_SIZE; y++) {
      for (let x = 0; x < BOARD_SIZE; x++) cells.push({ x: y % 2 ? BOARD_SIZE - 1 - x : x, y });
    }
    const [food, ...snake] = cells;
    const state = tick(running({ snake, food: food!, direction: 'left' }));
    expect(state.status).toBe('won');
    expect(state.food).toBeNull();
  });
});

describe('collisions', () => {
  it.each<[Direction, Point]>([
    ['up', { x: 5, y: 0 }],
    ['down', { x: 5, y: BOARD_SIZE - 1 }],
    ['left', { x: 0, y: 5 }],
    ['right', { x: BOARD_SIZE - 1, y: 5 }],
  ])('ends the game at the %s wall', (direction, head) => {
    expect(tick(running({ snake: [head], direction })).status).toBe('over');
  });

  const square = [
    { x: 5, y: 5 },
    { x: 5, y: 6 },
    { x: 6, y: 6 },
    { x: 6, y: 5 },
  ];

  it('ends the game when the snake hits its body', () => {
    const snake = [...square, { x: 7, y: 5 }];
    expect(tick(running({ snake, direction: 'right' })).status).toBe('over');
  });

  it('may move into the cell its tail is leaving', () => {
    expect(tick(running({ snake: square, direction: 'right' })).status).toBe('running');
  });
});

describe('game flow', () => {
  it('pauses, resumes and restarts', () => {
    const paused = gameReducer(running({ score: 50 }), { type: 'togglePause' });
    expect(paused.status).toBe('paused');
    expect(gameReducer(paused, { type: 'togglePause' }).status).toBe('running');
    expect(gameReducer(paused, { type: 'start', seed: 2 })).toMatchObject({
      status: 'running',
      score: 0,
    });
  });

  it('speeds up to a limit', () => {
    expect(tickDelay(0)).toBe(160);
    expect(tickDelay(100)).toBe(120);
    expect(tickDelay(5000)).toBe(70);
  });
});
