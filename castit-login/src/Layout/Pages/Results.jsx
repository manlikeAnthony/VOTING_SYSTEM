import { useState } from "react";
import { Link } from "react-router-dom";
import { resultsRows } from "../../data/mockData.js";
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
  const rows = resultsRows.filter((r) => filter === "all" || r.state === filter);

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
              {rows.map((r) => (
                <tr key={r.slug}>
                  <td className="fw-semibold ci-leaf">{r.name}</td>
                  <td><StatusBadge status={r.status} /></td>
                  <td className="fw-semibold ci-leaf">{r.turnout}</td>
                  <td>{action(r)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
