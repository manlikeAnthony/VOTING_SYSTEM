import StatusBadge from "./StatusBadge.jsx";

// One position's result bars. Handles ties automatically.
export default function PositionResults({ position, showTitle = true }) {
  const sorted = position.candidates
    .map((candidate) => Array.isArray(candidate)
      ? { name: candidate[0], votes: candidate[1] }
      : candidate)
    .sort((a, b) => b.votes - a.votes);
  const total = position.totalVotes ?? sorted.reduce((sum, candidate) => sum + candidate.votes, 0);
  const top = sorted[0]?.votes ?? 0;
  const tie = sorted.length > 1 && sorted[1].votes === top;

  return (
    <div className="ci-card p-3 p-md-4">
      {showTitle && <h2 className="h6 ci-leaf fw-semibold mb-3">{position.name}</h2>}

      {sorted.map(({ name, votes, percentage }) => {
        const pct = percentage ?? (total ? Math.round((votes / total) * 100) : 0);
        const leading = votes === top && total > 0;
        const bar = leading ? (tie ? "ci-bar--tie" : "ci-bar--win") : "ci-bar--other";
        return (
          <div key={name} className="mb-3">
            <div className="d-flex align-items-center justify-content-between mb-1">
              <span className="fw-semibold">
                {name}
                {leading && (
                  <StatusBadge status={tie ? "tied" : "winner"} className="ms-3">
                    {tie ? "Tied" : "Winner"}
                  </StatusBadge>
                )}
              </span>
              <span className="fw-semibold">{votes.toLocaleString()} · {pct}%</span>
            </div>
            <div
              className={`progress ci-progress ${bar}`}
              role="progressbar"
              aria-label={`${name} ${pct}%`}
              aria-valuenow={pct}
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <div className="progress-bar" style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
