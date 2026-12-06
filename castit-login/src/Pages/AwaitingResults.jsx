import { Link } from "react-router-dom";

export default function AwaitingResults({ item }) {
  return (
    <div className="text-center mx-auto pt-4 pt-md-5" style={{ maxWidth: 520 }}>
      <div className="ci-icon-circle rounded-circle d-flex align-items-center justify-content-center mx-auto mb-4">
        <i className="bi bi-hourglass-split" />
      </div>

      <h1 className="h2 fw-semibold">Results aren’t out yet</h1>
      <p className="ci-muted">
        Voting for {item.title} closed on {item.closed}. The election officer is reviewing
        the count, and results will appear here once published.
      </p>

      {item.receipt && (
        <div className="ci-card d-inline-flex align-items-center gap-2 rounded-pill px-4 py-3 mb-4">
          <i className="bi bi-check-circle" style={{ color: "var(--ci-green)" }} />
          Your vote was recorded: {item.receipt}
        </div>
      )}

      <div>
        <Link to=".." relative="path" className="btn btn-ci btn-lg">Back to results</Link>
      </div>
    </div>
  );
}
