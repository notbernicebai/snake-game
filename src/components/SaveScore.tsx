import { useState, type FormEvent } from 'react';
import { MAX_NAME_LENGTH, type ScoreEntry } from '../api/scoreEntry';

interface Props {
  score: number;
  name: string;
  onNameChange: (name: string) => void;
  onSave: (entry: ScoreEntry) => Promise<void>;
}

export function SaveScore({ score, name, onNameChange, onSave }: Props) {
  const [phase, setPhase] = useState<'editing' | 'saving' | 'saved' | 'failed'>('editing');

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    setPhase('saving');
    try {
      await onSave({ name: name.trim(), score });
      setPhase('saved');
    } catch {
      setPhase('failed');
    }
  };

  if (phase === 'saved') return <p role="status">Score saved.</p>;

  return (
    <form className="save" onSubmit={onSubmit}>
      <label htmlFor="player-name">Your name</label>
      <div className="save-row">
        <input
          id="player-name"
          value={name}
          onChange={(event) => onNameChange(event.target.value)}
          maxLength={MAX_NAME_LENGTH}
          autoComplete="nickname"
          required
        />
        <button className="secondary" disabled={phase === 'saving'}>
          {phase === 'saving' ? 'Saving…' : 'Save score'}
        </button>
      </div>
      {phase === 'failed' && <p role="alert">Your score couldn’t be saved. Try again.</p>}
    </form>
  );
}
