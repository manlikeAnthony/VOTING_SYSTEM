import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api.js";
import Note from "../components/Shared/Note.jsx";

const csvCell = (value) => `"${String(value).replace(/"/g, '""')}"`;

export default function ExportPublish() {
  const { slug: electionId } = useParams();
  const [results, setResults] = useState(null);
  const [isPublished, setIsPublished] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      api(`/elections/${electionId}/results`),
      api(`/elections/${electionId}`),
    ])
      .then(([resultData, election]) => {
        setResults(resultData);
        setIsPublished(election.resultsReleased);
      })
      .catch((err) => setError(err.message));
  }, [electionId]);

  const downloadCsv = () => {
    const rows = [["Election", results.title], [], ["Position", "Candidate", "Votes", "Percentage"]];
    results.positions.forEach((position) => {
      position.candidates.forEach((candidate) => {
        rows.push([position.name, candidate.name, candidate.votes, `${candidate.percentage}%`]);
      });
    });
    const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${results.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-results.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const publish = async () => {
    setBusy(true);
    setError("");
    try {
      await api(`/elections/${electionId}/release-results`, { method: "POST" });
      setIsPublished(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Link to="/admin/results" className="ci-back d-inline-flex align-items-center gap-2 text-decoration-none mb-1">
        <i className="bi bi-arrow-left" />Back to results
      </Link>
      <h1 className="h2 fw-semibold mb-0">Export and publish</h1>
      <p className="ci-muted mb-4">Download the official results or release them to eligible voters.</p>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {!results && !error && <p className="ci-muted" role="status">Loading results…</p>}

      {results && (
        <>
          <div className="ci-card p-3 mb-3">
            <h2 className="h6 fw-semibold mb-1">Export results</h2>
            <p className="ci-muted">Download a CSV report or use your browser’s print dialog to save a PDF.</p>
            <div className="d-flex flex-wrap gap-2">
              <button type="button" className="btn btn-ci-outline btn-lg" onClick={downloadCsv}>
                <i className="bi bi-download me-2" />Download CSV
              </button>
              <button type="button" className="btn btn-ci-outline btn-lg" onClick={() => window.print()}>
                <i className="bi bi-printer me-2" />Print / PDF
              </button>
            </div>
          </div>

          <div className="ci-card p-3 mb-3">
            <h2 className="h6 fw-semibold mb-1">Publish to voters</h2>
            <p className="ci-muted mb-0">Publishing makes the final vote counts visible to eligible voters and cannot be undone.</p>
          </div>
          <Note icon="bi-exclamation-triangle" className="mb-3">
            Verify the results before publishing.
          </Note>
          {isPublished ? (
            <p className="ci-leaf fw-semibold"><i className="bi bi-check-circle me-2" />Results are published to voters.</p>
          ) : (
            <button type="button" className="btn btn-ci btn-lg px-4" disabled={busy} onClick={publish}>
              {busy ? "Publishing…" : "Publish results"}
            </button>
          )}
        </>
      )}
    </>
  );
}
