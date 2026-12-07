import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api.js";
import PageHeader from "../../components/Shared/PageHeader.jsx";
import StatusBadge from "../../components/Shared/StatusBadge.jsx";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "live", label: "Live" },
  { key: "closed", label: "Closed" },
  { key: "published", label: "Published" },
];

export default function Results({ role = "admin" }) {
  const [filter, setFilter] = useState("all");
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api(role === "admin" ? "/elections" : "/voter/elections")
      .then((elections) => setRows(elections.map((election) => {
        const state = election.status === "COMPLETED"
          ? (role === "admin" ? election.resultsReleased : election.resultsAvailable) ? "published" : "closed"
          : "live";
        const turnout = election.turnoutPercent !== undefined
          ? `${election.turnoutPercent}%`
          : election.eligibleCount
          ? `${Math.round((election.participationCount / election.eligibleCount) * 100)}%`
          : "—";
        return {
          slug: election.id,
          name: election.title,
          status: election.status === "COMPLETED" ? "Closed" : election.status[0] + election.status.slice(1).toLowerCase(),
          turnout,
          state,
        };
      })))
      .catch((err) => setError(err.message));
  }, [role]);

  const visibleRows = rows.filter((row) => filter === "all" || row.state === filter);

  const action = (r) => {
    if (r.state === "live") {
      return (
        <span className="ci-muted">
          <i className="bi bi-eye-slash me-2" />
          Hidden
        </span>
      );
    }
    if (r.state === "closed") {
      return role === "admin" ? (
        <Link to={r.slug} className="ci-link">Review and publish</Link>
      ) : (
        <span className="ci-muted">Awaiting publication</span>
      );
    }
    return <Link to={r.slug} className="ci-link">View results</Link>;
  };

  return (
    <>
      <PageHeader title="Results" subtitle="Results stay hidden until an election closes." />

      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      <div className="d-flex flex-wrap gap-2 mb-3">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            className={`btn ci-chip ${filter === f.key ? "active" : ""}`}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="ci-card overflow-hidden">
        <div className="table-responsive">
          <table className="table ci-table align-middle mb-0">
            <thead>
              <tr>
                <th>Election</th>
                <th>Status</th>
                <th>Turnout</th>
                <th>Results</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((r) => (
                <tr key={r.slug}>
                  <td className="fw-semibold ci-leaf">{r.name}</td>
                  <td><StatusBadge status={r.status} /></td>
                  <td className="fw-semibold ci-leaf">{r.turnout}</td>
                  <td>{action(r)}</td>
                </tr>
              ))}
              {visibleRows.length === 0 && (
                <tr><td colSpan={4} className="text-center ci-muted py-4">No elections in this results category.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
