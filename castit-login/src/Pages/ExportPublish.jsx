import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { resultDetails } from "../data/mockData.js";
import Note from "../components/Shared/Note.jsx";

const FORMATS = ["PDF", "CSV", "Excel"];

function Setting({ id, label, hint, checked, onChange }) {
  return (
    <div className="d-flex align-items-center justify-content-between gap-3 py-3">
      <label htmlFor={id}>
        <div className="fw-semibold">{label}</div>
        {hint && <div className="ci-muted">{hint}</div>}
      </label>
      <div className="form-check form-switch m-0 ci-switch">
        <input id={id} className="form-check-input" type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      </div>
    </div>
  );
}

export default function ExportPublish() {
  const { slug } = useParams();
  const heading = resultDetails[slug]?.heading ?? "these results";

  const [format, setFormat] = useState("PDF");
  const [fullCounts, setFullCounts] = useState(true);
  const [turnout, setTurnout] = useState(true);
  const [showResults, setShowResults] = useState(true);
  const [showCounts, setShowCounts] = useState(true);
  const [published, setPublished] = useState(false);

  const download = () => {
    // TODO: generate the report on your server
    console.log("Download", { format, fullCounts, turnout });
  };

  const publish = () => {
    // TODO: call your API to publish
    console.log("Publish", { slug, showResults, showCounts });
    setPublished(true);
  };

  return (
    <>
      <Link to="/admin/results" className="ci-back d-inline-flex align-items-center gap-2 text-decoration-none mb-1">
        <i className="bi bi-arrow-left" />
        Back to results
      </Link>
      <h1 className="h2 fw-semibold mb-0">Export and publish</h1>
      <p className="ci-muted mb-4">Export for record keeping and publish here.</p>

      <div className="ci-card p-3 mb-3">
        <h2 className="h6 fw-semibold mb-1">Export report</h2>
        <div className="ci-rows">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 py-3">
            <span className="ci-leaf fw-semibold">Format</span>
            <div className="d-flex gap-2">
              {FORMATS.map((f) => (
                <button
                  key={f}
                  type="button"
                  className={`btn ci-chip btn-sm ${format === f ? "active" : ""}`}
                  onClick={() => setFormat(f)}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
          <Setting id="fullCounts" label="Include full vote counts" checked={fullCounts} onChange={setFullCounts} />
          <Setting id="turnout" label="Include turnout breakdown" checked={turnout} onChange={setTurnout} />
        </div>
        <button type="button" className="btn btn-ci-outline btn-lg mt-3" onClick={download}>
          <i className="bi bi-download me-2" />
          Download report
        </button>
      </div>

      <div className="ci-card p-3 mb-3">
        <h2 className="h6 fw-semibold mb-1">Publish to voters</h2>
        <div className="ci-rows">
          <Setting id="showResults" label="Show results to voters" hint="Voters can see winners and vote counts" checked={showResults} onChange={setShowResults} />
          <Setting id="showCounts" label="Show vote counts, not just winners" hint="Turn off to show winners only" checked={showCounts} onChange={setShowCounts} />
        </div>
      </div>

      <Note icon="bi-exclamation-triangle" className="mb-3">
        Publishing can’t be undone. Check the results first.
      </Note>

      {published ? (
        <p className="ci-leaf fw-semibold">
          <i className="bi bi-check-circle me-2" />
          {heading} published to voters.
        </p>
      ) : (
        <button type="button" className="btn btn-ci btn-lg px-4" onClick={publish}>Publish results</button>
      )}
    </>
  );
}
