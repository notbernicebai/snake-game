import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { createGame } from './game/engine';

/** A seed whose first fruit is straight ahead of the snake. */
const seed = Array.from({ length: 10_000 }, (_, i) => i + 1).find((candidate) => {
  const { food, snake } = createGame(candidate);
  return food!.y === snake[0]!.y && food!.x > snake[0]!.x;
})!;

const fetchMock = vi.fn<typeof fetch>();
const press = (code: string) => fireEvent.keyDown(document.body, { code });
const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const snakePoints = () => document.querySelector('.snake')!.getAttribute('points');

beforeEach(async () => {
  vi.useFakeTimers({ now: seed });
  localStorage.clear();
  fetchMock.mockImplementation(async (_url, init) =>
    Response.json(init?.method === 'POST' ? [JSON.parse(init.body as string)] : []),
  );
  vi.stubGlobal('fetch', fetchMock);
  render(<App />);
  await advance(0);
});

afterEach(() => {
  cleanup();
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('App', () => {
  it('plays a game through to a saved score', async () => {
    expect(screen.getByText(/No scores yet/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Start game' }));
    await advance(5000);

    expect(screen.getByRole('heading', { name: 'Game over' })).toBeInTheDocument();
    expect(screen.getByRole('img')).not.toHaveAccessibleName('Snake board, score 0');

    fireEvent.change(screen.getByLabelText('Your name'), { target: { value: 'Ada' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save score' }));
    await advance(0);
    expect(screen.getByText('Score saved.')).toBeInTheDocument();
    expect(screen.getByRole('listitem')).toHaveTextContent('Ada');

    fireEvent.click(screen.getByRole('button', { name: 'Play again' }));
    expect(screen.getByRole('img')).toHaveAccessibleName('Snake board, score 0');
  });

  it('starts and steers with the keyboard', async () => {
    press('ArrowUp');
    await advance(160);
    expect(snakePoints()).toMatch(/^6\.5,9\.5 /);
  });

  it('leaves the board uncovered during play', () => {
    expect(document.querySelector('.overlay')).toBeInTheDocument();
    press('Space');
    expect(document.querySelector('.overlay')).not.toBeInTheDocument();
  });

  it('freezes while paused', async () => {
    press('Space');
    await advance(160);
    press('Space');
    const before = snakePoints();
    await advance(1000);
    expect(snakePoints()).toBe(before);
    expect(screen.getByRole('heading', { name: 'Paused' })).toBeInTheDocument();
    press('Space');
    await advance(160);
    expect(snakePoints()).not.toBe(before);
  });

  it('pauses when the window loses focus', () => {
    press('Space');
    fireEvent.blur(window);
    expect(screen.getByRole('heading', { name: 'Paused' })).toBeInTheDocument();
  });

  it('lets players type WASD and spaces in their name', async () => {
    press('Space');
    await advance(5000);
    fireEvent.keyDown(screen.getByLabelText('Your name'), { code: 'Space' });
    expect(screen.getByRole('heading', { name: 'Game over' })).toBeInTheDocument();
  });
});
