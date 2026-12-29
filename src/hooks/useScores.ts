import { useCallback, useEffect, useState } from 'react';
import type { ScoreEntry } from '../api/scoreEntry';
import { fetchScores, submitScore, type Leaderboard } from '../api/scores';

export function useScores() {
  /** Null while the first request is in flight. */
  const [leaderboard, setLeaderboard] = useState<Leaderboard | null>(null);

  useEffect(() => {
    let active = true;
    void fetchScores().then((result) => {
      if (active) setLeaderboard(result);
    });
    return () => {
      active = false;
    };
  }, []);

  const save = useCallback(async (entry: ScoreEntry) => {
    setLeaderboard(await submitScore(entry));
  }, []);

  return { leaderboard, save };
}
