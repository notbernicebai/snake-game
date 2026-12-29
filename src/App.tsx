import { useState } from 'react';
import { Board } from './components/Board';
import { Leaderboard } from './components/Leaderboard';
import { SaveScore } from './components/SaveScore';
import { useGame } from './hooks/useGame';
import { useScores } from './hooks/useScores';

export function App() {
  const { game, start, togglePause, turn } = useGame();
  const { leaderboard, save } = useScores();
  const [name, setName] = useState('');
  const { status, score } = game;
  const finished = status === 'over' || status === 'won';

  return (
    <main>
      <header>
        <h1>Snake</h1>
        <p className="score">
          Score <strong>{score}</strong>
        </p>
        <button
          className="secondary"
          onClick={togglePause}
          disabled={status !== 'running' && status !== 'paused'}
        >
          {status === 'paused' ? 'Resume' : 'Pause'}
        </button>
      </header>

      <Board game={game} onTurn={turn}>
        {status === 'idle' && (
          <>
            <h2>Eat the fruit. Miss the walls.</h2>
            <p className="keyboard-hint">Steer with the arrow keys or WASD. Space pauses.</p>
            <p className="touch-hint">Swipe on the board to steer.</p>
            <button onClick={start}>Start game</button>
          </>
        )}
        {status === 'paused' && (
          <>
            <h2>Paused</h2>
            <button onClick={togglePause}>Resume game</button>
          </>
        )}
        {finished && (
          <>
            <h2>{status === 'won' ? 'You filled the board!' : 'Game over'}</h2>
            <p>You scored {score}.</p>
            {score > 0 && (
              <SaveScore score={score} name={name} onNameChange={setName} onSave={save} />
            )}
            <button onClick={start}>Play again</button>
          </>
        )}
      </Board>

      <Leaderboard data={leaderboard} />
    </main>
  );
}
