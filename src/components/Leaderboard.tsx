import type { Leaderboard as LeaderboardData } from '../api/scores';

export function Leaderboard({ data }: { data: LeaderboardData | null }) {
  return (
    <section className="leaderboard" aria-labelledby="leaderboard-title">
      <h2 id="leaderboard-title">Top scores</h2>
      {!data && <p>Loading scores…</p>}
      {data?.entries.length === 0 && <p>No scores yet. Yours could be the first.</p>}
      {data && data.entries.length > 0 && (
        <ol>
          {data.entries.map((entry, index) => (
            <li key={index}>
              <span className="rank">{index + 1}</span>
              <span className="name">{entry.name}</span>
              <span className="points">{entry.score}</span>
            </li>
          ))}
        </ol>
      )}
      {data?.source === 'device' && (
        <p className="note">The score server isn’t available, so scores are kept in this browser.</p>
      )}
    </section>
  );
}
