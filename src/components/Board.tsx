import { useRef, type PointerEvent, type ReactNode } from 'react';
import { BOARD_SIZE, type Direction, type GameState } from '../game/engine';

const SWIPE_PX = 24;
const HEAD_ANGLE: Record<Direction, number> = { right: 0, down: 90, left: 180, up: 270 };

interface Props {
  game: GameState;
  onTurn: (direction: Direction) => void;
  /** Shown on top of the board while the game isn’t running. */
  children: ReactNode;
}

export function Board({ game, onTurn, children }: Props) {
  const { snake, food, direction, score, status } = game;
  const head = snake[0]!;
  const swipeStart = useRef<{ x: number; y: number } | null>(null);

  const onPointerDown = (event: PointerEvent) => {
    swipeStart.current = { x: event.clientX, y: event.clientY };
  };
  const onPointerMove = (event: PointerEvent) => {
    if (!swipeStart.current) return;
    const dx = event.clientX - swipeStart.current.x;
    const dy = event.clientY - swipeStart.current.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_PX) return;
    if (Math.abs(dx) > Math.abs(dy)) onTurn(dx > 0 ? 'right' : 'left');
    else onTurn(dy > 0 ? 'down' : 'up');
    // Restart from here so one drag can make several turns.
    swipeStart.current = { x: event.clientX, y: event.clientY };
  };
  const endSwipe = () => {
    swipeStart.current = null;
  };

  return (
    <div
      className="board"
      data-status={status}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endSwipe}
      onPointerCancel={endSwipe}
      onPointerLeave={endSwipe}
    >
      <svg
        viewBox={`0 0 ${BOARD_SIZE} ${BOARD_SIZE}`}
        role="img"
        aria-label={`Snake board, score ${score}`}
      >
        <defs>
          <pattern id="checks" width="2" height="2" patternUnits="userSpaceOnUse">
            <path className="check" d="M0 0h1v1H0zM1 1h1v1H1z" />
          </pattern>
        </defs>
        <rect width={BOARD_SIZE} height={BOARD_SIZE} fill="url(#checks)" />
        {food && (
          <g transform={`translate(${food.x + 0.5} ${food.y + 0.5})`}>
            <circle className="food" cy="0.06" r="0.36" />
            <path className="leaf" d="M0 -0.26Q0.04 -0.54 0.34 -0.5Q0.28 -0.24 0 -0.26Z" />
          </g>
        )}
        <polyline
          className="snake"
          points={snake.map(({ x, y }) => `${x + 0.5},${y + 0.5}`).join(' ')}
        />
        <g
          className="eyes"
          transform={`translate(${head.x + 0.5} ${head.y + 0.5}) rotate(${HEAD_ANGLE[direction]})`}
        >
          <circle cx="0.12" cy="-0.18" r="0.09" />
          <circle cx="0.12" cy="0.18" r="0.09" />
        </g>
      </svg>
      {status !== 'running' && <div className="overlay">{children}</div>}
    </div>
  );
}
