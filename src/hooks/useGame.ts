import { useCallback, useEffect, useReducer } from 'react';
import { createGame, gameReducer, tickDelay, type Direction } from '../game/engine';

const KEY_DIRECTIONS: Partial<Record<string, Direction>> = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
};

export function useGame() {
  const [game, dispatch] = useReducer(gameReducer, null, () => createGame(Date.now()));
  const { status } = game;
  const delay = tickDelay(game.score);

  const start = useCallback(() => dispatch({ type: 'start', seed: Date.now() }), []);
  const togglePause = useCallback(() => dispatch({ type: 'togglePause' }), []);
  const turn = useCallback((direction: Direction) => dispatch({ type: 'turn', direction }), []);

  useEffect(() => {
    if (status !== 'running') return;
    const timer = setInterval(() => dispatch({ type: 'tick' }), delay);
    return () => clearInterval(timer);
  }, [status, delay]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest('input')) return;

      const direction = KEY_DIRECTIONS[event.code];
      if (direction && (status === 'idle' || status === 'running')) {
        event.preventDefault();
        if (status === 'idle') start();
        turn(direction);
      } else if (event.code === 'Space' && !event.repeat && !target?.closest('button')) {
        // A focused button already handles Space itself.
        event.preventDefault();
        if (status === 'running' || status === 'paused') togglePause();
        else start();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [status, start, togglePause, turn]);

  useEffect(() => {
    const pause = () => dispatch({ type: 'pause' });
    window.addEventListener('blur', pause);
    document.addEventListener('visibilitychange', pause);
    return () => {
      window.removeEventListener('blur', pause);
      document.removeEventListener('visibilitychange', pause);
    };
  }, []);

  return { game, start, togglePause, turn };
}
