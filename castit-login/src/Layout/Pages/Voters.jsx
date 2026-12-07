import { useCallback, useEffect, useState } from "react";
import { api } from "../../api.js";
import PageHeader from "../../components/Shared/PageHeader.jsx";
import StatusBadge from "../../components/Shared/StatusBadge.jsx";

const EMPTY_FORM = { name: "", email: "", matricNumber: "", temporaryPassword: "" };

export default function Voters() {
  const [voters, setVoters] = useState(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const [updatingId, setUpdatingId] = useState("");

  const load = useCallback(async () => {
    try {
      setError("");
      setVoters(await api("/admin/voters"));
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const createVoter = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/admin/voters", { method: "POST", body: form });
      setForm(EMPTY_FORM);
      setShowCreate(false);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const toggleStatus = async (voter) => {
    setUpdatingId(voter.id);
    setError("");
    try {
      await api(`/admin/voters/${voter.id}/status`, {
        method: "PATCH",
        body: { isActive: !voter.isActive },
      });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId("");
    }
  };

  const all = voters ?? [];
  const counts = [
    { key: "All", count: all.length },
    { key: "Active", count: all.filter((voter) => voter.isActive).length },
    { key: "Inactive", count: all.filter((voter) => !voter.isActive).length },
  ];
  const q = query.trim().toLowerCase();
  const rows = all.filter((voter) => {
    const status = voter.isActive ? "Active" : "Inactive";
    return (filter === "All" || status === filter) &&
      (!q || voter.name.toLowerCase().includes(q) ||
        (voter.matricNumber ?? "").toLowerCase().includes(q) ||
        voter.email.toLowerCase().includes(q));
  });

  return (
    <>
      <PageHeader title="Voters">
        <button type="button" className="btn btn-ci btn-lg" onClick={() => setShowCreate((shown) => !shown)}>
          <i className="bi bi-person-plus me-2" />
          {showCreate ? "Cancel" : "Add voter"}
        </button>
      </PageHeader>

      <p className="ci-muted small mb-3">
        Students can also create their own voter accounts from the public registration page.
      </p>
      {error && (
        <div className="alert alert-danger d-flex justify-content-between align-items-center" role="alert">
          {error}
          <button type="button" className="btn btn-sm btn-outline-danger" onClick={load}>Retry</button>
        </div>
      )}

      {showCreate && (
        <form className="ci-card p-3 p-md-4 mb-4" onSubmit={createVoter}>
          <h2 className="h5 fw-semibold">Create voter account</h2>
          <div className="row g-3">
            {[
              ["name", "Full name", "text"],
              ["email", "Email", "email"],
              ["matricNumber", "Student number", "text"],
              ["temporaryPassword", "Temporary password", "password"],
            ].map(([key, label, type]) => (
              <div className="col-md-6" key={key}>
                <label htmlFor={`voter-${key}`} className="form-label">{label}</label>
                <input
                  id={`voter-${key}`}
                  type={type}
                  className="form-control"
                  value={form[key]}
                  onChange={(event) => setForm({ ...form, [key]: event.target.value })}
                  minLength={key === "temporaryPassword" ? 8 : undefined}
                  required
                />
              </div>
            ))}
          </div>
          <button type="submit" className="btn btn-ci mt-3" disabled={busy}>
            {busy ? "Creating…" : "Create account"}
          </button>
        </form>
      )}

      <div className="d-flex flex-wrap gap-2 mb-3">
        {counts.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`btn ci-chip ${filter === item.key ? "active" : ""}`}
            onClick={() => setFilter(item.key)}
          >
            {item.key} {item.count}
          </button>
        ))}
      </div>

      <div className="input-group mb-3">
        <span className="input-group-text"><i className="bi bi-search" /></span>
        <input
          type="search"
          className="form-control"
          placeholder="Search by name, student number or email"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      <div className="ci-card overflow-hidden">
        <div className="table-responsive">
          <table className="table ci-table align-middle mb-0">
            <thead>
              <tr><th>Name</th><th>Student no.</th><th>Email</th><th>Status</th><th /></tr>
            </thead>
            <tbody>
              {rows.map((voter) => (
                <tr key={voter.id}>
                  <td className="fw-semibold">{voter.name}</td>
                  <td>{voter.matricNumber || "—"}</td>
                  <td>{voter.email}</td>
                  <td><StatusBadge status={voter.isActive ? "Active" : "Inactive"} /></td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-link p-0 text-decoration-none"
                      style={{ color: "var(--ci-terracotta)" }}
                      disabled={updatingId === voter.id}
                      onClick={() => toggleStatus(voter)}
                    >
                      {updatingId === voter.id ? "Updating…" : voter.isActive ? "Deactivate" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
              {voters === null && (
                <tr><td colSpan={5} className="text-center ci-muted py-4">Loading voters…</td></tr>
              )}
              {voters !== null && rows.length === 0 && (
                <tr><td colSpan={5} className="text-center ci-muted py-4">
                  {all.length === 0 ? "No voters yet." : "No voters match your search."}
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <div className="mt-3 ci-muted">Showing {rows.length} of {all.length}</div>
    </>
  );
}
