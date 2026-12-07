import StatusBadge from "./StatusBadge.jsx";

// One position's result bars. Handles ties automatically.
export default function PositionResults({ position, showTitle = true }) {
  const sorted = [...position.candidates].sort((a, b) => b[1] - a[1]);
  const total = sorted.reduce((sum, [, votes]) => sum + votes, 0);
  const top = sorted[0][1];
  const tie = sorted.length > 1 && sorted[1][1] === top;

  return (
    <div className="ci-card p-3 p-md-4">
      {showTitle && <h2 className="h6 ci-leaf fw-semibold mb-3">{position.name}</h2>}

      {sorted.map(([name, votes]) => {
        const pct = Math.round((votes / total) * 100);
        const leading = votes === top;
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
