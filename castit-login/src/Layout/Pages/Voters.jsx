import { useState } from "react";
import { voters, voterCounts } from "../../data/mockData.js";
import PageHeader from "../../components/Shared/PageHeader.jsx";
import StatusBadge from "../../components/Shared/StatusBadge.jsx";

export default function Voters() {
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const rows = voters.filter(
    (v) =>
      (filter === "All" || v.status === filter) &&
      (!q || v.name.toLowerCase().includes(q) || v.studentNo.includes(q))
  );

  return (
    <>
      <PageHeader title="Voters">
        <button type="button" className="btn btn-ci-outline btn-lg">
          <i className="bi bi-upload me-2" />
          Import CSV
        </button>
        <button type="button" className="btn btn-ci btn-lg">
          <i className="bi bi-plus-lg me-2" />
          Add voter
        </button>
      </PageHeader>

      <div className="d-flex flex-wrap gap-2 mb-3">
        {voterCounts.map((c) => (
          <button
            key={c.key}
            type="button"
            className={`btn ci-chip ${filter === c.key ? "active" : ""}`}
            onClick={() => setFilter(c.key)}
          >
            {c.key} {c.count}
          </button>
        ))}
      </div>

      <div className="input-group mb-3">
        <span className="input-group-text"><i className="bi bi-search" /></span>
        <input
          type="search"
          className="form-control"
          placeholder="Search by name or student number"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="ci-card overflow-hidden">
        <div className="table-responsive">
          <table className="table ci-table align-middle mb-0">
            <thead>
              <tr>
                <th>Name</th>
                <th>Student no.</th>
                <th>Email</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((v) => (
                <tr key={v.id}>
                  <td className="fw-semibold">{v.name}</td>
                  <td>{v.studentNo}</td>
                  <td>{v.email}</td>
                  <td><StatusBadge status={v.status} /></td>
                  <td>
                    <button type="button" className="btn btn-link p-0 text-decoration-none" style={{ color: "var(--ci-terracotta)" }}>
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center ci-muted py-4">
                    No voters match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-3">
        <span className="ci-muted">Showing 1 to {rows.length} of 4,820</span>
        <div className="d-flex gap-2">
          <button type="button" className="btn ci-chip" disabled>Previous</button>
          <button type="button" className="btn btn-ci">Next</button>
        </div>
      </div>
    </>
  );
}
