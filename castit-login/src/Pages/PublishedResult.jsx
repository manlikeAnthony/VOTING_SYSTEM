import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api.js";
import BackLink from "../components/Shared/BackLink.jsx";
import StatusBadge from "../components/Shared/StatusBadge.jsx";
import PositionResults from "../components/Shared/PositionResults.jsx";

export default function PublishedResult() {
  const { slug: electionId } = useParams();
  const [results, setResults] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api(`/elections/${electionId}/results`)
      .then(setResults)
      .catch((err) => setError(err.message));
  }, [electionId]);

  if (error) return <>
    <BackLink>Back to results</BackLink>
    <div className="alert alert-danger" role="alert">{error}</div>
  </>;
  if (!results) return <p className="ci-muted" role="status">Loading results…</p>;

  return (
    <>
      <div className="d-flex flex-wrap align-items-start justify-content-between gap-3 mb-4">
        <div>
          <StatusBadge status="published">Published</StatusBadge>
          <h1 className="h2 fw-semibold mt-2 mb-1">{results.title}: results</h1>
          <div className="ci-muted">{results.totalBallots} votes · {results.turnoutPercent}% turnout</div>
        </div>
        <button type="button" className="btn btn-ci-outline btn-lg" onClick={() => window.print()}>
          Export PDF
        </button>
      </div>

      <div className="d-flex flex-column gap-3 mb-4">
        {results.positions.map((position) => (
          <PositionResults key={position.positionId} position={position} />
        ))}
      </div>
      <p className="ci-muted px-2">Results are published by the election officer after voting closes.</p>
    </>
  );
}
