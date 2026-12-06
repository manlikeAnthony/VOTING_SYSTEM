import { Link } from "react-router-dom";
import { votingElection, upcomingElections, pastElections } from "../../data/mockData.js";
import StatusBadge from "./StatusBadge.jsx";

export function OpenElectionCard() {
  const e = votingElection;
  return (
    <div className="ci-card p-3 p-md-4">
      <StatusBadge status="open">Open</StatusBadge>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mt-3">
        <h2 className="h4 fw-semibold mb-0">{e.title}</h2>
        <Link to={`/voter/elections/${e.id}`} className="btn btn-ci btn-lg px-4">
          Vote now
        </Link>
      </div>
      <div className="ci-leaf d-flex align-items-center gap-2 mt-3">
        <i className="bi bi-clock" />
        {e.closesIn}
        <span>•</span>
        {e.positions.length} positions
      </div>
    </div>
  );
}

export function UpcomingList() {
  return (
    <div className="row g-3">
      {upcomingElections.map((u) => (
        <div className="col-md-6" key={u.id}>
          <div className="ci-card p-3 h-100">
            <div className="fw-semibold">{u.title}</div>
            <div className="ci-muted">{u.starts}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function PastList() {
  return (
    <div className="ci-card overflow-hidden">
      {pastElections.map((p, i) => (
        <div
          key={p.slug}
          className={`d-flex align-items-center justify-content-between px-3 py-3 ${i > 0 ? "border-top" : ""}`}
          style={{ borderColor: "var(--ci-border)" }}
        >
          <span className="fw-semibold">{p.title}</span>
          <Link to={`/voter/results/${p.slug}`} className="ci-gold-link">
            View results
          </Link>
        </div>
      ))}
    </div>
  );
}
