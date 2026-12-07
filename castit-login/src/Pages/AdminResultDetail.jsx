import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api.js";
import BackLink from "../components/Shared/BackLink.jsx";
import StatusBadge from "../components/Shared/StatusBadge.jsx";
import PositionResults from "../components/Shared/PositionResults.jsx";

export default function AdminResultDetail() {
  const { slug: electionId } = useParams();
  const [results, setResults] = useState(null);
  const [active, setActive] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    api(`/elections/${electionId}/results`)
      .then(setResults)
      .catch((err) => setError(err.message));
  }, [electionId]);

  if (error) {
    return <>
      <BackLink>Back to results</BackLink>
      <div className="alert alert-danger" role="alert">{error}</div>
    </>;
  }
  if (!results) return <p className="ci-muted" role="status">Loading results…</p>;

  const turnout = `${results.turnoutPercent}%`;
  return (
    <>
      <div className="d-flex flex-wrap align-items-start justify-content-between gap-3 mb-3">
        <div>
          <StatusBadge status="closed">Closed</StatusBadge>
          <h1 className="h2 fw-semibold mt-2 mb-1">{results.title}</h1>
          <div className="ci-muted">{results.status}</div>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Link to="publish" className="btn btn-ci-outline btn-lg px-4">Export</Link>
        </div>
      </div>

      <div className="row row-cols-2 row-cols-lg-3 g-3 mb-3">
        {[
          ["Total votes", results.totalBallots],
          ["Turnout", turnout],
          ["Positions", results.positions.length],
        ].map(([label, value]) => (
          <div className="col" key={label}>
            <div className="ci-card p-3 h-100">
              <div className="ci-leaf">{label}</div>
              <div className="fs-2 fw-bold ci-leaf">{value}</div>
            </div>
          </div>
        ))}
      </div>

      {results.positions.length > 0 && (
        <>
          <div className="d-flex flex-wrap gap-2 mb-3">
            {results.positions.map((position, index) => (
              <button
                key={position.positionId}
                type="button"
                className={`btn ci-chip ${active === index ? "active" : ""}`}
                onClick={() => setActive(index)}
              >
                {position.name}
              </button>
            ))}
          </div>
          <PositionResults position={results.positions[active]} />
        </>
      )}
    </>
  );
}
