import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../../api.js";
import PageHeader from "../../components/Shared/PageHeader.jsx";
import StatusBadge from "../../components/Shared/StatusBadge.jsx";

// Backend voter -> table row.
// "Pending" = active account that has never signed in (e.g. just imported from a CSV).
const toRow = (v) => ({
  id: v.id,
  name: v.name,
  studentNo: v.matricNumber || "—",
  email: v.email,
  status: !v.isActive ? "Inactive" : v.lastLoginAt ? "Active" : "Pending",
});

const TEMPLATE = "name,email,matric number\nAda Okonkwo,ada@school.edu.ng,20/1234\n";

export default function Voters() {
  const [voters, setVoters] = useState(null); // null = still loading
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState(null); // { ok, text, errors }
  const fileRef = useRef(null);

  const load = useCallback(async () => {
    try {
      setError("");
      const data = await api("/admin/voters");
      setVoters(data.map(toRow));
    } catch (err) {
      setError(err.message);
      setVoters((v) => v ?? []);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // lets the same file be chosen again
    if (!file) return;
    setImporting(true);
    setResult(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const r = await api("/admin/voters/import", { method: "POST", form });
      setResult({
        ok: r.created > 0,
        text: `Imported ${r.created} voter${r.created === 1 ? "" : "s"}. ${r.skipped} row${r.skipped === 1 ? "" : "s"} skipped.`,
        errors: r.errors,
      });
      await load();
    } catch (err) {
      setResult({ ok: false, text: err.message, errors: [] });
    } finally {
      setImporting(false);
    }
  };

  const all = voters ?? [];
  const counts = ["All", "Active", "Pending", "Inactive"].map((key) => ({
    key,
    count: key === "All" ? all.length : all.filter((v) => v.status === key).length,
  }));

  const q = query.trim().toLowerCase();
  const rows = all.filter(
    (v) =>
      (filter === "All" || v.status === filter) &&
      (!q || v.name.toLowerCase().includes(q) || v.studentNo.toLowerCase().includes(q) || v.email.includes(q))
  );

  const templateHref = `data:text/csv;charset=utf-8,${encodeURIComponent(TEMPLATE)}`;

  return (
    <>
      <PageHeader title="Voters">
        <input ref={fileRef} type="file" accept=".csv,text/csv" className="d-none" onChange={handleFile} />
        <button type="button" className="btn btn-ci-outline btn-lg" disabled={importing} onClick={() => fileRef.current?.click()}>
          {importing ? (
            <span className="spinner-border spinner-border-sm me-2" />
          ) : (
            <i className="bi bi-upload me-2" />
          )}
          {importing ? "Importing…" : "Import CSV"}
        </button>
        <button type="button" className="btn btn-ci btn-lg">
          <i className="bi bi-plus-lg me-2" />
          Add voter
        </button>
      </PageHeader>

      <p className="ci-muted small mb-3">
        CSV columns: name, email, matric number.{" "}
        <a href={templateHref} download="voters-template.csv">Download a template</a>. Imported voters sign in with Google or
        use “Forgot password” to set their own password.
      </p>

      {result && (
        <div className={`alert ${result.ok ? "alert-success" : "alert-warning"} alert-dismissible`} role="alert">
          {result.text}
          {result.errors.length > 0 && (
            <ul className="small mb-0 mt-2">
              {result.errors.slice(0, 10).map((er) => (
                <li key={er.row}>Row {er.row}{er.email ? ` (${er.email})` : ""}: {er.message}</li>
              ))}
              {result.errors.length > 10 && <li>…and {result.errors.length - 10} more.</li>}
            </ul>
          )}
          <button type="button" className="btn-close" aria-label="Close" onClick={() => setResult(null)} />
        </div>
      )}

      {error && (
        <div className="alert alert-danger d-flex justify-content-between align-items-center" role="alert">
          {error}
          <button type="button" className="btn btn-sm btn-outline-danger" onClick={load}>Retry</button>
        </div>
      )}

      <div className="d-flex flex-wrap gap-2 mb-3">
        {counts.map((c) => (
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
          placeholder="Search by name, student number or email"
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
              {voters === null && (
                <tr>
                  <td colSpan={5} className="text-center ci-muted py-4">Loading voters…</td>
                </tr>
              )}
              {voters !== null && rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center ci-muted py-4">
                    {all.length === 0 ? "No voters yet. Import a CSV to add some." : "No voters match your search."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-3 ci-muted">
        Showing {rows.length} of {all.length}
        {all.length >= 500 && " (the server returns the first 500 voters)"}
      </div>
    </>
  );
}
